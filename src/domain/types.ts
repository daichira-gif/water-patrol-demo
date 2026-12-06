export type Status='EXCLUDED'|'WATERING'|'UNKNOWN'|'DUE'|'DEFERRED'|'SCHEDULED';
export type Action='START'|'COMPLETE'|'SKIP'|'SET_NEXT_CHECK'|'SET_INTERVAL'|'CORRECT';
export interface Field {fieldId:string;name:string;areaId:string;geometry:{type:'Polygon';coordinates:number[][][]};crop:'rice'|'soybean';variety:string;areaA:number;waterTrackingEnabled:boolean;checkIntervalDays:number|null;skipRecheckDays:number;fieldRevision:number}
export interface WaterEvent {eventId:string;operationId:string;fieldId:string;occurredAt:string;recordedAt:string;actorId:string;source:'WEB'|'MOCK_LINE'|'ADMIN';action:Action;payload:Record<string,any>;fieldRevisionBefore:number;fieldRevisionAfter:number}
export interface Board {boardId:string;fieldId:string|null;lat:number;lng:number;category:string;title:string;memo:string;actorId:string;updatedAt:string}
export interface Item {fieldId:string;fieldRevision:number;derivedStatus:Status;reason:string;nextCheckDate:string|null;allowedActions:Action[]}
export interface Notification {notificationId:string;generatedAt:string;stateRevision:number;items:Item[]}
export interface AppState {schemaVersion:number;revision:number;seedVersion:string;demoNow:string;fields:Field[];waterEvents:WaterEvent[];signboards:Board[];notifications:Notification[];processedOperationIds:string[]}
export interface Command {type:'WATER'|'NEXT_DAY'|'NOTIFY'|'BOARD_SAVE'|'BOARD_DELETE'|'MIGRATE_GEOGRAPHY';operationId:string;fieldId?:string;expectedRevision?:number;action?:Action;payload?:Record<string,any>;source?:WaterEvent['source']}
