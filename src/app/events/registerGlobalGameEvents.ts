import { GAME_CONFIG } from "../core/GameConfig";
import { GameEventType } from "./GameEvents";
import EventManager from "../../engine/utils/EventManager";

export function registerGlobalGameEvents() {
  const eventManager = EventManager.getInstance();

  const handleCtaPress = () => {
    window.location.href = GAME_CONFIG.ctaUrl;
  };

  eventManager.on(GameEventType.CTA_BUTTON_PRESSED, handleCtaPress);

  return () => {
    eventManager.off(GameEventType.CTA_BUTTON_PRESSED, handleCtaPress);
  };
}
