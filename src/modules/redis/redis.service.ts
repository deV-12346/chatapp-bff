import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy{
    private client:Redis
    constructor(private readonly config:ConfigService){
        this.client = new Redis({
            host:this.config.get<string>("REDIS_HOST",'localhost'),
            password:this.config.get<string>("REDIS_PASSWORD"),
            port:this.config.get<number>("REDIS_PORT",6379),
            lazyConnect:true,
            retryStrategy:(times)=>{
                return Math.min(times * 50 ,2000)
            }
        })
        this.client.on("connect",()=>{
        console.log("Redis connected")
        })
        this.client.on('error',(error)=>{
         console.log("Failed to connect with redis",error)
        })
        this.client.on('end',()=>{
            console.log("Redis connection ended")
        })
    }
    async onModuleInit(){
        await this.client.connect()
        console.log("Redis status......",this.client.status)
    }
    getClient():Redis{
        return this.client
    }
    async onModuleDestroy() {
        console.log("Destroying Redis connection...");
        await this.client.quit();
        console.log("Redis connection closed");
    }
}