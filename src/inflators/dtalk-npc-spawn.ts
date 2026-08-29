import { HubsWorld } from "../app";
import { EntityID } from "../utils/networking-types";

export function inflateDtAvatar(_world: HubsWorld, eid: EntityID, _props: {}) {
  console.log("[inflateDtAvatar] Dt_avatar marker eid:", eid);
  (APP as any).dtalkAvatarSpawnEid = eid;
}
