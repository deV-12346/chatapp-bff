import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { UserModule } from './modules/users/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { ChatModule } from './modules/chat/chat.module';
import { RedisModule } from './modules/redis/redis.module';
import { GroupChatModule } from './modules/group-chat/group-chat.module';
import { CloudinaryModule } from './modules/cloudinary/cloudinary.module';
import { NodeMailerModule } from './modules/nodemailer/nodemailer.module';
import { NotificationModule } from './modules/notification/notification.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    SequelizeModule.forRoot({
      dialect: 'postgres',
      // uri:process.env.DB_URL,
      database: process.env.DB_DATABASE,
      password: process.env.DB_PASSWORD,
      username: process.env.DB_USERNAME,
      port: Number(process.env.DB_PORT),
      host: process.env.DB_HOST,
      autoLoadModels: true,
      // synchronize:true
    }),
    UserModule,
    AuthModule,
    ChatModule,
    RedisModule,
    GroupChatModule,
    CloudinaryModule,
    NodeMailerModule,
    NotificationModule
  ],
  controllers: [AppController],
  providers: [AppService, 
],
})
export class AppModule {}
