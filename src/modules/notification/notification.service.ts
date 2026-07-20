import { BadGatewayException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { NotificationModel } from './model/notification.model';
import { MessageDto } from '../chat/dto/message.dto';
import { scan } from 'rxjs';
import { QueryTypes, Sequelize } from 'sequelize';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class NotificationService {
  constructor(
    @InjectModel(NotificationModel)
    private readonly notififcationModel: typeof NotificationModel,
    @InjectConnection() private readonly sequelize: Sequelize,
    private readonly redisService:RedisService,
  ) {}
  async getPendingNotification(user_id: number) {
    try {
      const key = `notification:${user_id}`
      const redis = this.redisService.getClient()
      const cacheNotification = await redis.get(key)
      if(cacheNotification){
        return JSON.parse(cacheNotification)
      }
      const notify = await this.sequelize.query(
        `
        SELECT 
          COUNT(n.id) AS total,
          u.username AS receiver,
          uu.username AS sender,
          n.from_user_id,
          uu.profile_picture,
          n.conversation_id as conversationid
         FROM notifications AS n
      
        INNER JOIN users AS u
          ON u.u_id = n.to_user_id
      
        INNER JOIN users AS uu
          ON uu.u_id = n.from_user_id
      
        WHERE n.to_user_id = :user_id
      
        GROUP BY n.from_user_id, u.username, uu.username,uu.profile_picture,n.conversation_id
       `,
         {
         replacements: { user_id },
         type: QueryTypes.SELECT,
        },
      );
      await redis.set(key,JSON.stringify(notify),"EX",3600)
      return notify;
    } catch (error) {
      throw error;
    }
  }
  async saveNotification(messageBody: MessageDto, message_id: number) {
    try {
      const key = `notification:${messageBody.to_user_id}`
      const save = await this.notififcationModel.create({
        to_user_id: messageBody.to_user_id,
        from_user_id: messageBody.senderid,
        conversation_id: messageBody.conversationid,
        message_id: message_id,
        message_preview: messageBody.message,
      });
      await this.redisService.getClient().del(key)
    } catch (error) {
      throw error;
    }
  }
  async readUserNotification(body:{conversationid:number,from_user_id:number,to_user_id:number}):Promise<boolean>{
    try {
      console.log("body",body)
      const readAll = await this.notififcationModel.destroy({
        where:{
          conversation_id:body.conversationid,
          from_user_id:body.from_user_id,
          to_user_id:body.to_user_id
        }
      })
      console.log("read ",readAll)       
      const key = `notification:${body.to_user_id}`
      await this.redisService.getClient().del(key)
      return true
    } catch (error) {
      throw error
    }
  }

   async clearAllNotification(u_id){
     try {
      await this.notififcationModel.destroy({where:{to_user_id:u_id}})
      const key = `notification:${u_id}`
      await this.redisService.getClient().del(key)
      return true
     } catch (error) {
      throw error
     }   
  }
}
