// Export only pure image production. UI state and events belong to React.
import "./art.js";
import "./cardCanvas.js";
export type Gear = {id:string; hat:string; neck:string; eyes:string; tone:number; finish:number};
export interface Choices {
  id?:string; on?:string[]; marks?:number[]; style?:string; key?:number;
  gear?:Gear; dark?:boolean; palette?:string;
}
interface Item {id:string; label:string; disabled?:boolean; group?:string}
export interface CanvasResult {
  id?:string; png:string; alt:string; off:string;
  fields:(Item & {checked:boolean; parent?:string})[];
  templates:Item[]; marks:number[]; medals:Item[]; ties:string[]; limit:number;
  outfit?:{roles:(Item & {score:number;search:string})[];options:(Item & {items:Item[]})[];
    gear:Gear;signature:Gear;joy:string;hello:string[];legend:string;count:number;detail:string};
}
declare function drawKMRCard(data:object, options:Choices):CanvasResult;
declare function drawKMRCompanion(key:string,style?:string):string;
export const draw = drawKMRCard;
export const icon = drawKMRCompanion;
