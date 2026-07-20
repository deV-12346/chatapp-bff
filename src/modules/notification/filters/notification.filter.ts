import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import {Socket} from "socket.io"
@Catch()
export class  NotificationException implements ExceptionFilter {
    catch(exception: any, host: ArgumentsHost) {
      const client = host.switchToWs().getClient<Socket>()
      client.emit("notification-error",{
        success:false,
        message:"Something went wrong"
      })
    }
}