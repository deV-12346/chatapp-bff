import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { Socket  } from "socket.io";
@Catch()
export class GroupChatExceptionFilter implements ExceptionFilter {
    catch(exception: any, host: ArgumentsHost) {
        const client = host.switchToWs().getClient<Socket>()
        client.emit('group-error',{
            success:false,
            message:"Something went wrong"
        })
    }
}