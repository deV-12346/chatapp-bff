import { Ack, ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";
import { status_type } from "../users/model/user.model";
import { MessageDto } from "./dto/message.dto";
import { NotificationService } from "../notification/notification.service";
import { NotificationGateway } from "../notification/notification.gateway";
import { UseFilters } from "@nestjs/common";
import { ChatExceptionFilter } from "./filters/chat.filter";


@UseFilters(ChatExceptionFilter) // using chat filter exeception  dont need to write try catch 
@WebSocketGateway({
    cors : {
    origin:"http://localhost:3000"
    },
    namespace:"chat"
})
export class ChatGateway  implements OnGatewayConnection,OnGatewayDisconnect {
    @WebSocketServer() server:Server; 
    constructor(
      private readonly chatService:ChatService,
      private readonly notificationService:NotificationService,
      private readonly notificationGateways:NotificationGateway
    ){}
    // when user connect on sokcet 
    async handleConnection(client: Socket) {
        console.log("user connected ......")
        const userId = client.handshake.query.userid as string;

        const [user] = await Promise.all([
            this.chatService.updateUserStatus(userId,status_type.online),
            this.chatService.setUserOnline(Number(userId)),
        ])

        
        client.join(`user_${userId}`)
        this.server.emit("send-status",{
            user_id:Number(userId),
            status:user?.status,
            last_seen:user?.last_seen
        })

    }
  // when user disconnect on sokcet 
    async handleDisconnect(client: Socket) {
        console.log("user disconnected ......")
        const userId = client.handshake.query.userid as string;
        const [user] = await Promise.all([
          this.chatService.updateUserStatus(userId,status_type.offline),
          this.chatService.setUserOffline(Number(userId)),
        ])
        await this.chatService.clearUserCurrentConversation(Number(userId))
        this.server.emit("send-status",{
          user_id:user?.u_id,
          status:"offline",
          last_seen:user?.last_seen
        })
    }
    
    // when user join the particular conversation 
    @SubscribeMessage('join-conversation')
    async HandleEvent(
    @MessageBody() body:{u_id:number,other_u_id:number,offset:number},
    @ConnectedSocket() client:Socket,
    ){
        const conversation_id = await this.chatService.StartConverstion(body)
        await this.chatService.setUserCurrentConversation(body.u_id,conversation_id)
        client.join(`room_${conversation_id}`)
        const messages = await this.chatService.GetMessage(conversation_id,body?.offset)
        return {conversation_id,messages}
    }
    
    // when user leave - conversation 
    @SubscribeMessage("leave-conversation")
    async handleLeaveConversation(
     @MessageBody() body:{user_id:number,conversation_id:number},
      @ConnectedSocket() client:Socket
    ){
      client.leave(`room_${body.conversation_id}`)
      console.log("user left from conversation ......")
      await this.chatService.clearUserCurrentConversation(body.user_id)
      return {success:true}
    }


    //load - more mesaages on scroll top 
    @SubscribeMessage('load-more-message')
    async HandleMoreMessages(
     @MessageBody() body:{conversation_id:number,offeset:number},
    @ConnectedSocket() client:Socket,
    ){
      const messages = await this.chatService.GetMessage(body.conversation_id,body.offeset) 
      const hasMore = messages.length === 40
      return {messages,hasMore}
    }

    //when sender  send message then  send the message to receiver 
    @SubscribeMessage("send-message")
    async handleSendMessage(
      @MessageBody() body:MessageDto,
      @ConnectedSocket() client:Socket,
    ){
      const response = await this.chatService.SaveMessage(body)
      const room = `room_${body.conversationid}`
      client.to(room).emit("receive-message",response)

      //check user current opened conversation 
      const receiver = await this.chatService.getReceiver(body.conversationid,body.senderid) // find receiver 
      const userActiveConversation = await this.chatService.getUserCurrentConversation(receiver?.user_id!)
      const isConnected = Number(userActiveConversation) === body.conversationid

      // send last-message to both sender and receiver 
      const last_message = await this.chatService.getLastMessage(body.conversationid)
      console.log("last message.",last_message)
      this.server.to(`user_${receiver?.user_id}`).emit("update-last-message",{...last_message,sender_id:body.senderid,receiver_id: receiver?.user_id})
      this.server.to(`user_${body.senderid}`).emit("update-last-message", {...last_message,sender_id:body.senderid,receiver_id: receiver?.user_id})
  
      // if user already in conversation mark all  messages seen else send notification 
      if(isConnected){
         await this.chatService.markAsRead(body.conversationid,receiver?.user_id!,body.senderid)
      }else{
        //save notification in the DB and send 
        await this.notificationService.saveNotification(body,response.msg_id)
        await this.notificationGateways.emitToUser(receiver?.user_id!)
         const unreadCount = await this.chatService.getUnreadCount(body.conversationid,body.senderid)
         this.server.to(`user_${receiver?.user_id}`).emit("unread-count",{
         senderId:body.senderid,
         unread_count:unreadCount?.count
        })

       }
       return response
    }
    
    // when user starts typing 
    @SubscribeMessage("typing")
    handleTyping(@ConnectedSocket() client:Socket,@MessageBody() body:{user_id:number,conversation_id:number}){
      const room = `room_${body.conversation_id}`
      //send typing indicator for reciever 
      client.to(room).emit('user-typing',{
        user_id:body.user_id,
        conversation_id:body.conversation_id,
        typing:true
      })
      return {typing:true}
    }
   
    //when user stops typing 
    @SubscribeMessage("stop-typing")
    handleStopTyping(@ConnectedSocket() client:Socket,@MessageBody() body:{user_id:number,conversation_id:number}){
      const room = `room_${body.conversation_id}`
      //stop typing indicator for reciever 
      client.to(room).emit('user-stop-typing',{
        user_id:body.user_id,
        typing:false
      })
      return {typing:false}
    }

    //when user reads messsges 
    @SubscribeMessage("message-read")
    async handleMarkasRead(@ConnectedSocket() client:Socket,
    @MessageBody() body:{sender_id:number,conversation_id:number,reader_id:number}){
       await this.chatService.markAsRead(body.conversation_id,body.reader_id,body.sender_id)

       this.server.to(`room_${body.conversation_id}`).emit('message-seen',{
        conversation_id:body.conversation_id,
        user_id:body.sender_id,
       })
    }
}