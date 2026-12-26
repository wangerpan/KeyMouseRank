import {useEffect, useState} from "react";

export function CompanionIcon({keyName,size=48,variant}:{keyName:string;size?:number;variant?:string}) {
  const [image,setImage]=useState("");
  useEffect(()=>{
    let active=true;
    setImage("");
    void import("../studio/loader").then(m=>{if(active)setImage(m.icon(keyName,variant))}).catch(()=>{});
    return ()=>{active=false};
  },[keyName,variant]);
  return image?<img alt="" src={image} width={size} height={size}/>:null;
}
