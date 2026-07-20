import { CallHandler, ExecutionContext, Injectable ,NestInterceptor} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
interface ResponseType<T> {
   success:boolean,
   message:string,
   statusCode:number,
   data:T 
}
@Injectable()
export class ResponseInterceptor<T> implements  NestInterceptor<T,ResponseType<T>> {
    intercept(ctx:ExecutionContext,next:CallHandler<T>):Observable<any>{
        return next.handle().pipe(
        map((data: any) => ({
            ...data,
            success: true,
            message: data?.message ?? "Resource Fetched successfully"
        }))
    )
    }
}