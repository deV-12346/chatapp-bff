import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";

@Injectable()
export class Jwtstrategy extends PassportStrategy(Strategy,'jwt'){
     constructor(){
         super({
           jwtFromRequest: (req)=>{
                  return req?.cookies?.accessToken
           },
           secretOrKey:process.env.ACCESS_TOKEN_KEY as string
        }) 
     }
     async validate(payload){
          return payload 
     }
}