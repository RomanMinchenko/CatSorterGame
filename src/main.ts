import { setEngine } from "./app/getEngine";
import { LoadScreen } from "./app/screens/load/LoadScreen";
import { MainScreen } from "./app/screens/main/MainScreen";
import { CreationEngine } from "./engine/engine";
import "@pixi/sound";
import EventManager from "./engine/utils/EventManager";
import { GameEventType } from "./app/events/GameEvents";

const engine = new CreationEngine();
setEngine(engine);

(async () => {
  await engine.init({
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    resizeTo: window,
    background: "#1E1E1E",
    resizeOptions: { minWidth: 1500, minHeight: 2000, letterbox: false },
  });

  EventManager.getInstance().on(GameEventType.CTA_BUTTON_PRESSED, () => {
    window.location.href = "https://example.com";
  });

  await engine.navigation.showScreen(LoadScreen);
  await engine.navigation.showScreen(MainScreen);
})();
