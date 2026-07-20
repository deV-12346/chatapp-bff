import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer"
export const NodeMailerProvider = {
    provide:"MAIL_TRANSPORTER",
    inject: [ConfigService],
    useFactory:(config:ConfigService)=>{
       return nodemailer.createTransport({
        host:config.get('MAIL_HOST'),
        port:Number(config.get('MAIL_PORT')),
        secure:true,
        auth:{
            user:config.get('MAIL_USER'),
            pass:config.get('MAIL_PASS')
        }},
        {
            from:`"No Reply" <${config.get('MAIL_USER')}>`
        }
        ); 
        }     
}
