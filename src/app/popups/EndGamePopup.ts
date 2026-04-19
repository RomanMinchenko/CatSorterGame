import { animate } from "motion";
import { BlurFilter, Container, NineSliceSprite, Sprite, Texture, Ticker } from "pixi.js";

import { engine } from "../getEngine";
import CooldownManager from "../system/CooldownManager";
import { GameEventType } from "../events/GameEvents";
import EventManager from "../../engine/utils/EventManager";

export class EndGamePopup extends Container {
  private likeIcon!: Sprite;
  private bg!: NineSliceSprite;
  private cooldownManager!: CooldownManager;

  constructor() {
    super();
  }

  public update(time: Ticker) {
    this.cooldownManager.update(time.deltaMS);
  }

  public resize(width: number, height: number) {
    const centerX = width / 2;
    const centerY = height / 2;

    this.likeIcon.x = centerX;
    this.likeIcon.y = centerY;

    this.bg.x = centerX;
    this.bg.y = centerY;
    this.bg.width = width;
    this.bg.height = height;
  }

  public async show() {
    const currentEngine = engine();
    if (currentEngine.navigation.currentScreen) {
      currentEngine.navigation.currentScreen.filters = [
        new BlurFilter({ strength: 5 }),
      ];
    }

    this.bg.alpha = 0;
    await animate(this.bg, { alpha: 1 }, { duration: 0.2, ease: "linear" });

    const iconInitialY = this.likeIcon.y;
    this.likeIcon.y = -this.likeIcon.height * 0.5;
    this.likeIcon.visible = true;
    await animate(this.likeIcon, { y: iconInitialY }, {
      duration: 0.5,
      ease: "backOut",
    });
  }

  public prepare() {
    this.initBg();
    this.initLikeIcon();
    this.initCooldownManager();

    this.listenSignals();
  }

  private initBg() {
    this.bg = new NineSliceSprite({
      texture: Texture.from("overlay.png"),
      anchor: 0.5,
      leftWidth: 16,
      topHeight: 16,
      rightWidth: 16,
      bottomHeight: 16,
    });
    this.bg.interactive = true;
    this.addChild(this.bg);
  }

  private initLikeIcon() {
    this.likeIcon = new Sprite({
      texture: Texture.from("like.png"),
      anchor: 0.5,
    });
    this.likeIcon.interactive = true;
    this.likeIcon.visible = false;
    this.addChild(this.likeIcon);
  }

  private initCooldownManager() {
    this.cooldownManager = new CooldownManager();
    this.cooldownManager.add(2, () => {
      this.animateIdleLikeIcon();
    });
  }

  private animateIdleLikeIcon() {
    const likeIconInitialY = this.likeIcon.y;
    animate(
      this.likeIcon as Sprite,
      {
        rotation: [0, -0.15, 0.15, 0],
        y: [likeIconInitialY, likeIconInitialY - 50, likeIconInitialY],
      },
      {
        duration: 0.5,
        ease: "easeIn",
      }
    );
  }

  private listenSignals() {
    const { bg, likeIcon } = this;

    [bg, likeIcon].forEach(element => {
      element.on("pointerdown", () => {
        this.onWinScreenClick();
      });
    });
  }

  private onWinScreenClick() {
    EventManager.getInstance().emit(GameEventType.CTA_BUTTON_PRESSED);
  }
}
