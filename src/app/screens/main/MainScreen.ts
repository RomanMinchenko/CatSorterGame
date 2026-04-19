import { FancyButton } from "@pixi/ui";
import { animate } from "motion";
import type { AnimationPlaybackControls } from "motion/react";
import type { Ticker } from "pixi.js";
import { Container, Sprite, Texture, TilingSprite } from "pixi.js";

import CooldownManager from "../../system/CooldownManager";
import GameField from "./component/GameField";
import EventManager from "../../../engine/utils/EventManager";
import { GameEventType } from "../../events/GameEvents";
import { engine } from "../../getEngine";
import { EndGamePopup } from "../../popups/EndGamePopup";
import { Button } from "../../ui/Button";

export class MainScreen extends Container {
  public static assetBundles = [];

  private ctaButton!: FancyButton;
  private bg!: TilingSprite;
  private ctaText!: Sprite;
  private gameField!: GameField;
  private cooldownManager!: CooldownManager;
  private paused = false;

  constructor() {
    super();
  }

  public prepare() {
    this.createBg();
    this.createCTAButton();
    this.createCTAText();
    this.createCoolDownManager();
    this.createGameField();
    this.listenGameEvents();
  }

  public update(_time: Ticker) {
    if (this.paused) return;

    this.cooldownManager.update(_time.deltaMS);
  }

  public async pause() {
    this.interactiveChildren = false;
    this.paused = true;
  }

  public async resume() {
    this.interactiveChildren = true;
    this.paused = false;
  }

  public reset() { }

  public resize(width: number, height: number) {
    const ratio = width / height;
    const isWideScreen = ratio > 1.5;

    const ctaButtonRatioX = isWideScreen ? 0.25 : 0.5;
    const ctaButtonOffsetY = isWideScreen ? 0.6 : 0.9;
    this.ctaButton.x = width * ctaButtonRatioX;
    this.ctaButton.y = height * ctaButtonOffsetY;

    const ctaTextRatioX = isWideScreen ? 0.25 : 0.5;
    const ctaTextRatioY = isWideScreen ? 0.4 : 0.1;
    this.ctaText.x = width * ctaTextRatioX;
    this.ctaText.y = height * ctaTextRatioY;

    const { width: gameFieldWidth, height: gameFieldHeight } = this.gameField.getBounds();
    const gameFieldRatioX = isWideScreen ? 0.65 : 0.5;
    let scale = Math.max(Math.min(1, 0.5 / ratio), 0.8);
    scale = isWideScreen ? 1 : scale;
    this.gameField.scale.set(scale);
    this.gameField.x = width * gameFieldRatioX - gameFieldWidth / 2;
    this.gameField.y = height * 0.5 - gameFieldHeight / 2;

    this.bg.width = width;
    this.bg.height = height;
    this.bg.x = width * 0.5;
    this.bg.y = height * 0.5;
  }

  public async show(): Promise<void> {
    const elementsToAnimate = [
      this.ctaButton,
      this.bg,
      this.ctaText,
      this.gameField,
    ];

    let finalPromise!: AnimationPlaybackControls;
    for (const element of elementsToAnimate) {
      element.alpha = 0;
      finalPromise = animate(
        element,
        { alpha: 1 },
        { duration: 0.3, delay: 0.75, ease: "backOut" },
      );
    }

    await finalPromise;
  }

  public async hide() { }

  public blur() {
    // 
  }

  private createBg() {
    const bg = this.bg = new TilingSprite({
      texture: Texture.from("back.png"),
      anchor: 0.5,
    });
    this.addChild(bg);
  }

  private createCTAButton() {
    this.ctaButton = new Button();
    this.ctaButton.on("pointerdown", () => this.onCtaButtonPress());
    this.addChild(this.ctaButton);
  }

  private onCtaButtonPress() {
    EventManager.getInstance().emit(GameEventType.CTA_BUTTON_PRESSED);
  }

  private createCTAText() {
    const ctaText = this.ctaText = new Sprite({
      texture: Texture.from("CTA.png"),
      anchor: 0.5,
      scale: 1,
    });
    this.addChild(ctaText);
  }

  private createCoolDownManager() {
    this.cooldownManager = new CooldownManager();
    this.cooldownManager.add(3, () => this.animateCTA(this.ctaButton));
    this.cooldownManager.add(5, () => this.animateCTA(this.ctaText));
  }

  private createGameField() {
    this.gameField = new GameField();
    this.addChild(this.gameField);
  }

  private animateCTA(item: Sprite | FancyButton) {
    animate(item,
      { scale: [1, 1.1, 1] },
      {
        duration: 0.5,
        ease: "easeInOut",
        bounce: 0.25,
        repeat: 1,
        repeatType: "reverse"
      },
    );
  }

  private listenGameEvents() {
    EventManager.getInstance().on(GameEventType.ALL_CATS_ASLEEP, () => {
      engine().navigation.presentPopup(EndGamePopup);
    });
  }
}
