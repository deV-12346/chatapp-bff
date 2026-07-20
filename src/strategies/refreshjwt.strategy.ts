import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";

@Injectable()
export class RefreshJwtstrategy extends PassportStrategy(Strategy,'refresh-jwt'){
     constructor(){
         super({
           jwtFromRequest: (req)=>{
               console.log("Refresh token",req.cookies.refreshToken)
               if(!req?.cookies?.refreshToken){
                    throw new UnauthorizedException('Unauthorized access')
               }
               return req?.cookies?.refreshToken
           },
           secretOrKey:process.env.REFRESH_TOKEN_KEY as string
        }) 
     }
     async validate(payload){
           console.log(
               "payload",payload
           )
          return payload 
     }
}