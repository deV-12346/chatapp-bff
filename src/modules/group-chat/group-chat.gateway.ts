import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { GroupService } from "./group-chat.service";
import { UseFilters, UseGuards } from "@nestjs/common";
import { GroupChatExceptionFilter } from "./filters/groupchat.filter";
import { AuthGuard } from "@nestjs/passport";
@WebSocketGateway({
    namespace:"group",
    cors:{
        origin:"http://localhost:3000",
        credentials: true, 
        methods:["GET","POST","PATCH","PUT"]  
    }
})
@UseFilters(GroupChatExceptionFilter)
export class GroupChatGateway implements OnGatewayConnection,OnGatewayDisconnect{
    @WebSocketServer() server:Server
    constructor(
        private readonly groupChatService: GroupService
    ){}
    async handleConnection(client:Socket) {
        const userid = client.handshake.query.userid
        console.log("client connected on group")
        const userRoom = "user-group-"+ userid
        await client.join(userRoom)
    }
    async handleDisconnect(client:Socket) {
        const userid = client.handshake.query.userid
        const userRoom = "user-group-"+ userid
        client.leave(userRoom)
        console.log("User disconnected from Group")
    }
    //when user enters or joins  particular group conversation  
    @SubscribeMessage("join-group-conversation")
    async handlejoinGroupConversation(@MessageBody() body:{conversation_id:number,user_id:number,offset:number},@ConnectedSocket() client:Socket){
       console.log("user joinned")
       client.join(`group-conversation-${body.conversation_id}`)   // user joined a group 
       await this.groupChatService.setUserCurrentConversation(body.conversation_id,body.user_id)   //save user and their current convo in redis
       await this.groupChatService.setUnReadCount(body.conversation_id,body.user_id)  ///
       const messages = await this.groupChatService.getMessages(body.conversation_id,body.offset)
       return {success:true,messages}
    }
      //when user leaves or back  particular group conversation  
    @SubscribeMessage("leave-group-conversation")
    async handleleaveGroupConversation(@MessageBody() body:{conversationId:number,userId:number},
    @ConnectedSocket() client:Socket){
        console.log("user left")
       client.leave(`group-conversation-${body.conversationId}`)
       await this.groupChatService.delUserCurrentConversation(body.conversationId,body.userId)   // delete the key from redis when leave the group conversation 
    }
    

    //when user starts typing 
    @SubscribeMessage("user-start-typing")
    startTyping(@MessageBody() body:{conversation_id:number,user_id:number,username:string,profile_picture:string},@ConnectedSocket() client:Socket){
      console.log("user start typing ....")
      client.to(`group-conversation-${body.conversation_id}`).emit("start-typing",{
        success:true,
        username:body.username,
        profile_picture:body.profile_picture,
        user_id:body.user_id
    })
    }

    //when user stop typing 
    @SubscribeMessage('user-stop-typing')
    stopTyping(@MessageBody() body:{conversation_id:number,user_id:number,username:string},@ConnectedSocket() client:Socket){
      console.log("user stop typing .......")
      client.to(`group-conversation-${body.conversation_id}`).emit("stop-typing",{success:true,username:body.username,user_id:body.user_id})  //send to everyone in the group exclude sender
    }


    @SubscribeMessage("send-group-message") // when sender send message 
    async sendMessage(@MessageBody() body:{sender_id:number, conversation_id:number, content?:string},@ConnectedSocket()client:Socket){

    const allReceiver = await this.groupChatService.getReceiver(body.conversation_id,body.sender_id)  //get all receiver


    const messageResponse = await this.groupChatService.saveMessage(body,allReceiver) //save in DB 
    client.to(`group-conversation-${body.conversation_id}`).emit("receive-group-message",messageResponse) // send to all receiver 


     const currentConversationMap = new Map()
     await Promise.all(allReceiver.map(async (user)=>{
        const res = await this.groupChatService.getUserCurrentConversation(user.user_id)   // check all receiver current conversation 
        if(Number(res) === body.conversation_id){
             return currentConversationMap.set(user.user_id,true)
        }else{
              return currentConversationMap.set(user.user_id,false)
        }
     }))

    await Promise.all(Array.from(currentConversationMap.entries()).map(async ([u_id,isConnected])=>{
       if(isConnected){
        await Promise.all([
            this.groupChatService.markAsRead(messageResponse.msg_id ,u_id),   // mark all message read
            this.groupChatService.setUnReadCount(body.conversation_id,u_id)  //set the unread count to 0
        ])
       }else{
        const unreadCount = await this.groupChatService.getUnreadCount(body.conversation_id,u_id)
        client.to(`user-group-${u_id}`).emit("unread-count",{
            conversation_id:body.conversation_id,
            user_id:u_id,
            count:unreadCount
        })
       }
    }))
    return messageResponse
    }
    //load-more-messages 
    @SubscribeMessage('load-more-message')
    async loadMoredMessges(@MessageBody() body:{conversation_id:number,offset:number}){
        console.log("offset.....",body.offset)
      const res = await this.groupChatService.getMessages(body.conversation_id,body.offset)
      return res
    }
}