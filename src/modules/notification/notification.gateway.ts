import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway ,WebSocketServer} from "@nestjs/websockets";
import { NotificationService } from "./notification.service";
import { Server ,Socket} from "socket.io";
import { UseFilters } from "@nestjs/common";
import { NotificationException } from "./filters/notification.filter";

@UseFilters(NotificationException)
@WebSocketGateway({
    cors:{
        origin:"http://localhost:3000"
    },
    namespace:"notification",
})

export class NotificationGateway implements OnGatewayConnection,OnGatewayDisconnect {
    @WebSocketServer() server : Server
    constructor(private readonly notificationService:NotificationService){}

    //when user connects to notification 
    async handleConnection(client: Socket) {
          console.log("user connected on notification .....")
          const userId = client.handshake.query.userid 
          client.join(`user_notif_${userId}`)
          console.log("connection client id:", client.id)
          const notification = await this.notificationService.getPendingNotification(Number(userId))   // send all pending  notification 
          client.emit("pending-notification",notification)

    }

    //when user disconnect from  notification 
    handleDisconnect(client: any) {
        console.log("user disconnected")
        console.log("DISCONNECTED", client.id)
    }

    //send new notitfication 
    async emitToUser(userId:number){
          const notification = await this.notificationService.getPendingNotification(userId)
          this.server.to(`user_notif_${userId}`).emit("pending-notification",notification)
    }

    //when user read a notification 
    @SubscribeMessage("read-notification")
    async readNotification(@MessageBody() body:{conversationid:number,from_user_id:number,to_user_id:number},
    @ConnectedSocket() client:Socket){
        const res = await this.notificationService.readUserNotification(body)
        if(res){
            const notification = await this.notificationService.getPendingNotification(body.to_user_id)  
            client.emit("pending-notification",notification)
           return res
        }else{
          return false
        }
    }

    //clear -all notification 
    @SubscribeMessage("clear-all")
    async handleClearNotification(@MessageBody() body:{user_id:number}){
       const res = await this.notificationService.clearAllNotification(body.user_id)
       console.log("response ",res)
       if(res){
        return {success:true}
       }
    }

}