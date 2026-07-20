import { InjectConnection, InjectModel } from "@nestjs/sequelize";
import { CreateGroup } from "./dto/createGroup.dto";
import { ConvoGroupModel } from "../chat/model/group.model";
import { ConversationParticipantModel, groupRoles } from "../chat/model/conversation_participant.model";
import { Conversation_type, ConverstionModel } from "../chat/model/converstion.model";
import { Sequelize } from "sequelize-typescript";
import { Injectable, NotFoundException } from "@nestjs/common";
import { RedisService } from "../redis/redis.service";
import { CloudinaryService } from "../cloudinary/cloudinary.service";
import { UploadImage } from "./types/uploadImage.types";
import { MessageModel } from "../chat/model/message.model";
import { Op, QueryTypes, where } from "sequelize";
import { SeenByModel } from "../chat/model/seen_by.model";
import { UserModel } from "../users/model/user.model";
@Injectable()
export class GroupService{
    constructor(
        @InjectConnection() private readonly sequelize:Sequelize,
        @InjectModel(SeenByModel) private readonly seenByModel:typeof SeenByModel,
        @InjectModel(MessageModel) private readonly messageModel:typeof MessageModel,
        @InjectModel(ConvoGroupModel) private readonly groupModel:typeof ConvoGroupModel,
        @InjectModel(ConversationParticipantModel) private readonly converstionParticipantModel: typeof ConversationParticipantModel,
        @InjectModel(ConverstionModel) private readonly converastion:typeof ConverstionModel,
        @InjectModel(UserModel) private readonly userModel:typeof UserModel,
        private readonly redisService:RedisService,
        private readonly cloudinaryService:CloudinaryService
    ){}

    // set user current conversation 
    async setUserCurrentConversation(conversation_id:number,user_id:number){
       const redis = this.redisService.getClient()
       await redis.set(`user-current-group:${user_id}`,conversation_id)
    }
    //get user curent cuonversation 
    async getUserCurrentConversation(user_id:number){
        const redis = this.redisService.getClient()
        const response = await redis.get(`user-current-group:${user_id}`)
        return response
    }
    // when user leaves the group conversation
    async delUserCurrentConversation(conversation_id:number,user_id:number){
        const redis = this.redisService.getClient()
        await redis.del(`user-current-group:${user_id}`)
    }
    //get all receiver 
    async getReceiver (conversation_id:number,sender_id:number)  {
        try {
            const  receivers = await this.converstionParticipantModel.findAll({where:{conversation_id,user_id:{
          [Op.ne]: sender_id,
        },
        },raw:true})
            return receivers
        } catch (error) {
            throw error 
        }
    }
    async createGroup(body:CreateGroup,file:Express.Multer.File,admin_id:number){
        const t = await this.sequelize.transaction()
        const image: UploadImage = {}
        try {
            const {users,groupName,groupDescription} = body
            //upload file to cloudinary if image exists
            if(file){
              const {secure_url,public_id} = await this.cloudinaryService.uploadFile(file,'GroupImage') 
              image.public_id = public_id
              image.secure_url = secure_url
            }

            //creating a group
            const group = await this.groupModel.create({
               group_name:groupName,
               group_description:groupDescription ?? null,
               image:image.secure_url ?? null,
               created_by:admin_id
            },{transaction:t})

            //creating a converstion of that group
            const converstion = await this.converastion.create({
                conversation_type:Conversation_type.group,
                group_id:group.get("group_id")
            },{transaction:t})
            const memebers = [{userId:admin_id,role:groupRoles.admin},...users]

            //adding memebers to conversation with admin 
            await this.converstionParticipantModel.bulkCreate(
            memebers.map((user)=>({
                conversation_id:converstion.get("conversation_id"),
                user_id:user.userId,
                role:user.role
            })),{transaction:t})
            await t.commit()
            await this.redisService.getClient().hset(`group:${group.dataValues.group_id}`,group.dataValues)
            await Promise.all(
                memebers.map((user)=>
                this.redisService.getClient().del(`user_groups:${user.userId}`)
            ))
            return {message:"Group created Successfully"}
        } catch (error) { 
            await t.rollback() 
            if(image.public_id){
                await this.cloudinaryService.deleteFile(image.public_id)
            }
            throw error
        }
    } 
    async getAllGroup(u_id: number) {
    try {
    const cache = await this.redisService.getClient().get(`user_groups:${u_id}`)
    if (cache) {
      return { groups: JSON.parse(cache) }
    }

    const [res] = await this.sequelize.query(`
    SELECT  
    d.group_id,
    d.group_name,
    d.image AS groupImage,
    d.group_description,
    c.created_at,
    creator.username AS admin,
    c.conversation_id,
    c.last_message_time,
    (
      SELECT COUNT(*)::int
      FROM message m2
      WHERE m2.convo_id = c.conversation_id
      AND m2.sender_id != :u_id
      AND NOT EXISTS (
        SELECT 1 FROM seen_by sb
        WHERE sb.msg_id = m2.msg_id
        AND sb.u_id = :u_id
      )
    ) AS unread_count,

    JSON_AGG(
      JSON_BUILD_OBJECT(
        'username', all_members.username,
        'u_id', all_members.u_id,
        'profilePicture', all_members.profile_picture
      )
    ) AS members

    FROM users AS a
    INNER JOIN conversation_participant AS b ON a.u_id = b.u_id
    INNER JOIN conversation AS c ON b.conversation_id = c.conversation_id
    INNER JOIN convo_group AS d ON d.group_id = c.group_id
    INNER JOIN users AS creator ON creator.u_id = d.created_by
    INNER JOIN conversation_participant AS all_member_convo 
    ON all_member_convo.conversation_id = c.conversation_id
    INNER JOIN users AS all_members 
    ON all_members.u_id = all_member_convo.u_id

    WHERE a.u_id = :u_id

   GROUP BY
    d.group_id,
    d.group_name,
    d.image,
    d.group_description,
    creator.username,
    creator.profile_picture,
    c.created_at,
    c.conversation_id,
    c.last_message_time

   ORDER BY COALESCE(c.last_message_time, c.created_at) DESC
    `, { replacements: { u_id } })

    if (!res || res.length === 0) {
      throw new NotFoundException("Group Not Found")
    }

    await this.redisService.getClient().set(
      `user_groups:${u_id}`,
      JSON.stringify(res),
      'EX', 1000
    )

    return { groups: res }
   } catch (error) {
    throw error
   }
    }
    async markAsRead(msg_id:number,u_id:number){
        console.log("message id ....",u_id)
        try {
             await this.seenByModel.create({
                msg_id,
                u_id
             })                   
        } catch (error) {
            console.log(error)
            throw error
        }
    }
    //get unRead from redis 
    async getUnreadCount(conversation_id:number,u_id:number){
     return this.redisService.getClient().get(`${conversation_id}:${u_id}`)
    }
    async setUnReadCount(conversation_id:number,u_id:number){
        const redis =  this.redisService.getClient()
        await redis.set(`${conversation_id}:${u_id}`,'0')
    }
    // get all messages 
    async getMessages(conversation_id,offset:number){
       try {
        console.log("offset ......",offset)
        const limit = 40
        const redis = this.redisService.getClient()
        const version = await redis.get(`group-conversation-messages:${conversation_id}:version`) ?? "1"
        const key = `group-conversation-messages:${conversation_id}:v:${version}:limit:${limit}:offset:${offset}`
        const cacheData = await redis.get(key)
        if(cacheData){
            console.log("Cache data ")
            return JSON.parse(cacheData)
        }
        const res = await this.sequelize.query(
            `
            select u.u_id,u.username,u.profile_picture,
            m.msg_id,m.convo_id,m.content,m.status,mm.url,
            mm.public_id,mm.type,m.created_at from message  as m 
            left join multimedia as mm
            on m.msg_id = mm.msg_id
            inner join users as u 
            on  m.sender_id = u.u_id 
            where m.convo_id = :conversation_id and  m.msg_id IN (
            SELECT msg_id
            FROM (
           SELECT DISTINCT msg_id, created_at
           FROM message
           WHERE convo_id = :conversation_id
           ORDER BY created_at DESC
           LIMIT 40 OFFSET :offset
           ) temp
           )
           order by created_at asc
            `,
            {
            replacements:{conversation_id,offset},
            type: QueryTypes.SELECT,
            }
        ) as any[]
        await redis.set(key,JSON.stringify(res),"EX",600)
        console.log("new data")
        return res
       } catch (error) {
        console.log(error)
        throw error
       }
    }
    // save message data in db 
    async saveMessage(body:{sender_id:number, conversation_id:number, content?:string},allReceiver:ConversationParticipantModel[]){
      try {
        const redis = this.redisService.getClient()
        const message = await this.messageModel.create({
           sender_id:body.sender_id,
           convo_id:body.conversation_id,
           content:body.content,
        })   // save message in db 
        await this.converastion.update({
        last_message:body.content,
        last_message_sender_id:body.sender_id
        },{where:{ conversation_id:body.conversation_id}})    //save the last message 
        const user = await this.userModel.findOne({
            where:{u_id:body.sender_id},
            raw:true
        })
        //increment the unread count
        await Promise.all(allReceiver.map((user)=> 
            this.redisService.getClient().incr(`${user.conversation_id}:${user.user_id}`)
        ))
        await  redis.incr(`group-conversation-messages:${body.conversation_id}:version`); // invalidate cache using version bump 
        await  redis.expire(`group-conversation-messages:${body.conversation_id}:version`,36000)   // auto expire after 10 hours
        return {
         content: message.dataValues.content,
         convo_id: message.dataValues.convo_id,
         created_at:message.dataValues.created_at,
         msg_id: message.dataValues.msg_id,
         profile_picture: user?.profile_picture,
         public_id: null,
         status: message.dataValues.status,
         type: null,
         u_id: user?.u_id,
         url:"",
         username: user?.username
        }
      } catch (error) {
        console.log("errror",error)
        throw error
      }
    }
}