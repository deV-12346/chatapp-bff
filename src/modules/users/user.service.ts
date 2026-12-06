import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { UserModel } from './model/user.model';
import { CreateUserDto } from './dto/CreateUser.dto';
import bcrypt from 'bcrypt';
import { VerifyOtp } from './dto/VerifyEmail.dto';
import { RedisService } from '../redis/redis.service';
import { QueryTypes, Sequelize } from 'sequelize';
import { NodeMailerService } from '../nodemailer/nodemodule.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
@Injectable()
export class UserService {
  constructor(
    @InjectModel(UserModel) private readonly userModel: typeof UserModel,
    private readonly nodeMailerService:NodeMailerService,
    private readonly redisService: RedisService,
    private readonly cloudinaryService:CloudinaryService,
    private readonly nodemailerService:NodeMailerService,
    @InjectConnection() private readonly sequelize: Sequelize,
  ) {}
  async register(dto: CreateUserDto) {
    try {
    const { email, password, username } = dto;
    const user = await this.userModel.findOne({
      where: { email },
      attributes: ['u_id', 'username', 'isVerified'],
    });
    console.log('user', user);
    if (user?.dataValues.isVerified) {
      throw new BadRequestException('Email already exists');
    } else {
      const otp = Math.floor(1000 + Math.random() * 9000);
      console.log('otp', otp);
      const otp_expiry = new Date(Date.now() + 1000 * 60 * 5);
      const hashedPassword = await bcrypt.hash(password, 10);

      if (user && !user.dataValues.isVerified) {
        await user.update({
          password: hashedPassword,
          otp,
          otp_expiry,
        });
      } else {
        const newUser = await this.userModel.create({
          username,
          email,
          password: hashedPassword,
          otp,
          otp_expiry,
          isVerified: false,
        });
      }
      await this.redisService.getClient().lpush(email,otp,'ex',200)
      // TEMP: email disabled (Render free plan blocks SMTP). Re-enable with an HTTP email API.
      // await this.nodeMailerService.sendOTP(email,otp)
      return {
          success: true,
          message: 'Otp sent successfully',
      };
    }
        } catch (error) {
            console.log("error......",error)
            throw error
        }
  }
  async verifyOtp(dto: VerifyOtp) {
    try {
      const { email, otp } = dto;
      const user = await this.userModel.findOne({
        where: { email },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }
      const db_otp = user.dataValues.otp;
      const now = new Date(Date.now());
      const db_otp_expiry = user.dataValues.otp_expiry;
      if (now > db_otp_expiry!) {
        throw new BadRequestException('Otp expired');
      }
      if (otp !== db_otp) {
        throw new BadRequestException('Invalid OTP');
      }
      await user.update({
        otp: null,
        otp_expiry: null,
        isVerified: true,
      });
      return {
        success: true,
        message: 'Registration success',
      };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
  async myProfile(u_id) {
    try {
      const cacheProfile = await this.redisService
        .getClient()
        .get(`user:${u_id}`);
      if (cacheProfile) {
        console.log('cache profile ......');
        return {
          success: true,
          message: 'Profile fetched',
          data: { user: JSON.parse(cacheProfile) },
        };
      }
      const user = await this.userModel.findOne({
        where: { u_id },
        attributes: [
          'u_id',
          'username',
          'email',
          'isVerified',
          'created_at',
          'updated_at',
          'profile_picture',
        ],
        raw: true,
      });
      console.log('data from db......', user);
      if (!user) {
        throw new NotFoundException('User not found');
      }
      await this.redisService
        .getClient()
        .set(`user:${u_id}`, JSON.stringify(user), 'EX', 3600);
      return {
        success: true,
        message: 'Profile fetched',
        data: { user },
      };
    } catch (error) {
      throw error;
    }
  }
  async AllUsers(u_id: number | string) {
        try {
          const users = await this.sequelize.query(`
            SELECT 
              u.u_id,
              u.username,
              u.email,
              u.profile_picture,
              u.status,
              u.last_seen,
              c.last_message,
              c.last_message_time,
              (
                SELECT COUNT(*)
                FROM message m
                WHERE m.convo_id = c.conversation_id
                  AND m.status = 'sent'
                  AND m.sender_id != :u_id
              ) as "unreadCount"
            FROM users u
            LEFT JOIN LATERAL (
              SELECT c2.conversation_id, c2.last_message, c2.last_message_time
              FROM conversation_participant cp1
              JOIN conversation c2 ON c2.conversation_id = cp1.conversation_id
                AND c2.group_id IS NULL
              JOIN conversation_participant cp2 
                ON cp2.conversation_id = c2.conversation_id
                AND cp2.u_id = :u_id
              WHERE cp1.u_id = u.u_id
              ORDER BY c2.last_message_time DESC NULLS LAST
              LIMIT 1
            ) c ON true
            WHERE u.u_id != :u_id
            ORDER BY c.last_message_time DESC NULLS LAST
          `, {
            replacements: { u_id },
            type: QueryTypes.SELECT
          }) as any[];
      
          const redis = await this.redisService.getClient();
      
          const allOnlineKeys = users.map((u) => `online:${u.u_id}`);
          const onlineResult = await redis.mget(...allOnlineKeys);
      
          const result = users.map((user, i) => ({
            ...user,
            // Keep SQL unreadCount, only fall back to 0
            unreadCount: parseInt(user.unreadCount || '0', 10),
            status: onlineResult[i] === 'online' ? 'online' : 'offline',
          }));
      
          return { users: result };
        } catch (error) {
          throw error;
        }
    }
  async uploadProfilePicture(u_id:number ,file:Express.Multer.File){
     try {
      const user = await this.userModel.findOne({
        where:{u_id},
        raw:true
      })
      if(!user){
        throw new NotFoundException("User not found")
      }
      const [{secure_url}] = await Promise.all([
        this.cloudinaryService.uploadFile(file,'Profile_picture'),
        user.profile_picture ? this.cloudinaryService.deleteFile(user.profile_picture) : Promise.resolve()
      ])
      await Promise.all([
        this.userModel.update({
          profile_picture:secure_url,
        },{where:{u_id}}),
        this.redisService.getClient().del(`user:${u_id}`)
      ])
      return {message:"Profile Picture uploaded"}
     } catch (error) {
      throw error
     }
  }
  
}
