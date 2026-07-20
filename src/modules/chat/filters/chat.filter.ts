import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { Socket  } from "socket.io";
@Catch()
export class ChatExceptionFilter implements ExceptionFilter {
    catch(exception: any, host: ArgumentsHost) {
        const client = host.switchToWs().getClient<Socket>()
        client.emit('error',{
            success:true,
            message:"Something went wrong"
        })
    }
}