import { ArgumentsHost, Catch, ExceptionFilter,HttpException, HttpStatus } from "@nestjs/common";
import { Request, Response } from "express";

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp()
        const response = ctx.getResponse<Response>()
        const statusCode = exception.getStatus() 
        const exceptionMessage = exception.getResponse() as any
         if(statusCode === HttpStatus.TOO_MANY_REQUESTS){
            return response.status(statusCode).json({
             success:false,
             message:"Please try again after few mintues",
             statusCode:statusCode
          })  
        }
        else if(exception instanceof HttpException){
          return response.status(statusCode).json({
             success:false,
             message:exceptionMessage.message,
             statusCode:statusCode
          })    
        } else{
        return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success:false,
            messgae:"Something went wrong",
            statusCode:HttpStatus.INTERNAL_SERVER_ERROR
        })
        }
    }
}
