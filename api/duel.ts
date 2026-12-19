import {handleRoom,productionStore} from '../server/roomService';
export default {
 fetch(request:Request){return handleRoom(request,productionStore());}
};
