import {  Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { status_type, UserModel } from '../users/model/user.model';
import { ConverstionModel } from './model/converstion.model';
import { ConversationParticipantModel } from './model/conversation_participant.model';
import { Op, QueryTypes, Sequelize } from 'sequelize';
import { MessageDto } from './dto/message.dto';
import {
  MessageAttributes,
  MessageModel,
  MessageStatus,
} from './model/message.model';
import { RedisService } from '../redis/redis.service';
import { SeenByModel } from './model/seen_by.model';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { response } from 'express';
import { MediaModel } from './model/media.model';

@Injectable()
export class ChatService {
  constructor(
    private readonly redisService: RedisService,
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(UserModel) private readonly userModel: typeof UserModel,
    @InjectModel(ConverstionModel)
    private readonly converstionModel: typeof ConverstionModel,
    @InjectModel(ConversationParticipantModel)
    private readonly conversationParticipantModel: typeof ConversationParticipantModel,
    @InjectModel(MessageModel)
    private readonly messageModel: typeof MessageModel,
    @InjectModel(SeenByModel) private readonly seenByModel: typeof SeenByModel,
    private readonly cloudinary: CloudinaryService,
    @InjectModel(MediaModel) private readonly mediaModel: typeof MediaModel,
  ) {}
  async setUserCurrentConversation(user_id: number, convo_id: number) {
    await this.redisService
      .getClient()
      .set(`${user_id}:current_convo`, JSON.stringify({ user_id, convo_id }));
  }

  async getUserCurrentConversation(user_id: number): Promise<number | null> {
    const data = await this.redisService
      .getClient()
      .get(`${user_id}:current_convo`);
      if (!data) return null;
    return JSON.parse(data).convo_id;
  }

  async clearUserCurrentConversation(user_id: number) {
    await this.redisService.getClient().del(`${user_id}:current_convo`);
  }
  async updateUserStatus(u_id: string | number | null, status: status_type) {
    try {
      if (!u_id) return;
      const res = await this.userModel.update(
        {
          status,
          last_seen: new Date(Date.now()),
        },
        { where: { u_id } },
      );
      const user = await this.userModel.findOne({ where: { u_id }, raw: true });
      return user;
    } catch (error) {
      throw error;
    }
  }
  async StartConverstion(body: { u_id: number; other_u_id: number }) {
    const t = await this.sequelize.transaction();
    try {
      const existingConverstion =
        await this.conversationParticipantModel.findOne({
          where: { user_id: body.u_id},
          include: [
            {
              model: ConverstionModel,
              required: true,
              where: { group_id: null },
              include: [
                {
                  model: ConversationParticipantModel,
                  required: true,
                  where: { user_id: body.other_u_id },
                },
              ],
            },
          ],
          transaction: t,
        });
      console.log('existing ', existingConverstion);
      if (existingConverstion) {
        t.commit();
        return existingConverstion.dataValues.conversation_id;
      }
      const res = await this.converstionModel.create({}, { transaction: t });
      await this.conversationParticipantModel.bulkCreate(
        [
          {
            conversation_id: res.dataValues.conversation_id,
            user_id: body.u_id,
          },
          {
            conversation_id: res.dataValues.conversation_id,
            user_id: body.other_u_id,
          },
        ],
        { transaction: t },
      );
      await t.commit();
      return res.dataValues.conversation_id;
    } catch (error) {
      await t.rollback();
      console.log('error', error);
      throw error;
    }
  }
  async SaveMessage(body: MessageDto) {
    const t = await this.sequelize.transaction();
    try {
      const files = body?.media ?? [];
      const redis = await this.redisService.getClient();
      const response = await this.messageModel.create(
        {
          content: body.message,
          convo_id: body.conversationid,
          sender_id: body.senderid,
        },
        { transaction: t },
      );
      await this.converstionModel.update({
        last_message:response.dataValues.content,
        last_message_time:response.dataValues.created_at,
        last_message_sender_id:response.dataValues.sender_id
      },{
        where:{conversation_id:body.conversationid},
        transaction: t 
      })

      if (files.length > 0) {
        await this.mediaModel.bulkCreate(
          files.map((file) => ({
            msg_id: response?.dataValues.msg_id,
            url: file?.secure_url,
            public_id: file?.public_id,
            type: file.type,
          })),
          { transaction: t },
        );
      }

      const receiver = await this.conversationParticipantModel.findOne({
        where: {
          conversation_id: body.conversationid,
          user_id: { [Op.ne]: body.senderid },
        },
        raw: true,
        transaction: t,
      });
      await t.commit();

       //Pipeline — 1 round trip
      const pipeline = this.redisService.getClient().pipeline()
      if (receiver) {
        pipeline.incr(`unread:${receiver.user_id}:${body.senderid}`);
      }
      pipeline.incr(`conversation:${body.conversationid}:version`); // invalidate cache using version bump 
      pipeline.expire(`conversation:${body.conversationid}:version`,36000)   // auto expire after 10 hours
      pipeline.del(`convo_last_msg:${body.conversationid}`)
      await pipeline.exec()
      return {
        ...response.dataValues,
        media: files.map((file) => ({
          url: file.secure_url,
          public_id: file.public_id,
          type: file.type,
        })),
      };
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }
  async GetMessage(conversation_id: number, offset: number) {
    try {
      const limit = 40;
      const redis = await this.redisService.getClient()
      const version = await redis.get(`conversation:${conversation_id}:version`) ?? "1"      
      const cacheKey = `convo:${conversation_id}:v${version}:limit:${limit}:offset:${offset}`; // get cache version
      const cache = await this.redisService.getClient().get(cacheKey);
      if (cache) {
        return JSON.parse(cache);
      }
      const rows = await this.sequelize.query(
        `
       SELECT 
         m.msg_id,
         m.sender_id,
         m.convo_id,
         m.content,
         m.created_at,
         m.status,
         mm.id AS media_id,
         mm.url AS media_url,
         mm.public_id AS media_public_id,
         mm.type AS media_type
       FROM message m
       LEFT JOIN multimedia mm 
       ON m.msg_id = mm.msg_id
       WHERE m.msg_id IN (
         SELECT msg_id
         FROM (
           SELECT DISTINCT msg_id, created_at
           FROM message
           WHERE convo_id = :conversation_id
           ORDER BY created_at DESC
           LIMIT :limit OFFSET :offset
         ) temp

        )
        
        ORDER BY m.created_at ASC
        `,
        {
          replacements: {
            conversation_id,
            limit,
            offset,
          },
          type: QueryTypes.SELECT,
        },
      ) as any[];
      const map = new Map<number, any>();
      for (const row of rows) {
        if (!map.has(row.msg_id)) {
          map.set(row.msg_id, {
            msg_id: row.msg_id,
            sender_id: row.sender_id,
            convo_id: row.convo_id,
            content: row.content,
            created_at: row.created_at,
            status: row.status,
            media: [],
          });
        }
        if (row.media_url) {
          map.get(row.msg_id).media.push({
            id: row.media_id,
            url: row.media_url,
            public_id: row.media_public_id,
            type: row.media_type,
          });
        }
      }

      const messages = Array.from(map.values());
      await this.redisService
        .getClient()
        .set(cacheKey, JSON.stringify(messages), 'EX', 60);
      return messages;
    } catch (error) {
      console.log('Message', error);
      throw error;
    }
  }
  async markAsRead(
    conversation_id: number,
    reader_id: number,
    sender_id: number,
  ) {
    try {
      const allUnreadMessage = await this.sequelize.query(
        `select * from message where convo_id = :conversation_id and 
            status != 'seen'and 
            sender_id != :reader_id `,
        {
          replacements: { conversation_id, reader_id },
          type: QueryTypes.SELECT,
        },
      ) as { msg_id: number }[];
      if (!allUnreadMessage.length) return;
      const response = await this.seenByModel.bulkCreate(
        allUnreadMessage.map((msg) => ({
          msg_id: msg.msg_id,
          u_id: reader_id,
          seen_at: new Date(),
        })),
        { ignoreDuplicates: true },
      );
      await this.sequelize.query(
        `update message
        set status = 'seen'
        where convo_id = :conversation_id and 
        status != 'seen'and 
        sender_id != :reader_id`,
        {
          replacements: { conversation_id, reader_id },
          type: QueryTypes.UPDATE,
        },
      );
      const pipeline = this.redisService.getClient().pipeline()
      pipeline.set(`unread:${reader_id}:${sender_id}`, '0');
      pipeline.incr(`conversation:${conversation_id}:version`); // invalidate cache using version bump like 1 -> 2 -> 3 
      pipeline.expire(`conversation:${conversation_id}:version`,36000)   // auto expire after 10 hours
      await pipeline.exec()
    } catch (error) {
      throw error;
    }
  }
  async setUserOnline(u_id: number) {
    const response =  await this.redisService
      .getClient()
      .set(`online:${u_id}`, 'online', 'EX', 3600);
      return response
  }
  async setUserOffline(u_id: number) {
    return await this.redisService.getClient().del(`online:${u_id}`);
  }
  async isUserOnline(u_id: number) {
    return await this.redisService.getClient().get(`online:${u_id}`);
  }
  async getUnreadCount(conversation_id: number, sender_id: number) {
    const receiver = await this.conversationParticipantModel.findOne({
      where: { conversation_id, user_id: { [Op.ne]: sender_id } },
      raw: true,
    });
    if (!receiver) return;
    const count = await this.redisService
      .getClient()
      .get(`unread:${receiver.user_id}:${sender_id}`);
    return { receiverId: receiver.user_id, count: parseInt(count ?? '0', 10) };
  }
  async setUnreadCount(receiverId: number, senderId: number) {
    await this.redisService
      .getClient()
      .set(`unread:${receiverId}:${senderId}`, '0');
  }
  async uploadMedia(u_id: number, files: Express.Multer.File[]) {
    try {
      const uploads = await Promise.all(
        files.map((file) => this.cloudinary.uploadFile(file, 'MessageMedia')),
      );
      console.log('upload files .......', uploads);
      return { data: uploads };
    } catch (error) {
      throw error;
    }
  }
  async getReceiver(conversation_id: number, sender_id: number) {
    return this.conversationParticipantModel.findOne({
      where: {
        conversation_id,
        user_id: {
          [Op.ne]: sender_id,
        },
      },
      raw: true,
    });
  }
  async getLastMessage(conversationId:number){
    try {
      const redis = this.redisService.getClient()
      const key = `convo_last_msg:${conversationId}`
      const cache = await redis.get(key)
      if(cache){
          console.log("cache result...",cache)
          return JSON.parse(cache)
      }
      const res = await this.sequelize.query(
        `select 
        conversation_id,
        last_message,
        last_message_time
        from conversation 
        where conversation_id=:conversationId`,
        {
        replacements: { conversationId },
        type: QueryTypes.SELECT,
        } 
      ) as any[]
      console.log("response of last message ..",res)
      await redis.set(key,JSON.stringify(res[0]),"EX",3600) 
      return res[0] 
    } catch (error) {
      throw error
    }
  }
}
