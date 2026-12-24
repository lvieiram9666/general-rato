import {handle} from '../../lib/radar.mjs'
export default async()=>{await handle('tick')}
export const config={schedule:'*/15 * * * *'}
