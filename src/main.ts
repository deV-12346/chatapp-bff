import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from "cookie-parser"
import { HttpExceptionFilter } from './utils/AllException.Filter';
import { ResponseInterceptor } from './utils/ResponseInterceptor';
import helmet from 'helmet';
import { frontendUrl } from './utils/cookie.options';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks()
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new HttpExceptionFilter) 
  app.useGlobalInterceptors(new ResponseInterceptor)
  app.useGlobalPipes( new ValidationPipe({
    whitelist:true,
    forbidNonWhitelisted:true,
    transform:true,
  }))
  app.use(helmet())
  app.use(cookieParser())
  app.enableCors({
    origin: ["http://localhost:3000","http://localhost:3001","https://talkfy-sooty.vercel.app",frontendUrl()],
    credentials:true
  })
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
