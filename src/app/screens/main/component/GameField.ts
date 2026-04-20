import { Container } from "pixi.js";
import { GAME_CONFIG } from "../../../core/GameConfig";
import Shelf from "./Shelf";
import Cat from "./Cat";
import EventManager from "../../../../engine/utils/EventManager";
import { GameEventType } from "../../../events/GameEvents";
import { ECatState } from "../../../core/enums";

export default class GameField extends Container {
  private cats: Record<string, Cat[]> = {};
  private shelves: Shelf[][] = [];

  constructor() {
    super();

    this.init();
  }

  public disableInput() {
    this.interactiveChildren = false;
  }

  public enableInput() {
    this.interactiveChildren = true;
  }

  private init() {
    this.initShelves();
    this.initCats();

    this.listenSignals();
  }

  private initShelves() {
    const { order, spacing } = GAME_CONFIG.gameField.shelves;

    for (let rowIndex = 0; rowIndex < order.length; rowIndex++) {
      if (!this.shelves[rowIndex]) {
        this.shelves[rowIndex] = [];
      }

      for (let shelfIndex = 0; shelfIndex < order[rowIndex].length; shelfIndex++) {
        const shelfFrame = order[rowIndex][shelfIndex];
        const shelf = new Shelf(shelfFrame);
        const { width, height } = shelf.getBounds();
        const x = shelf.width / 2 + shelfIndex * (width + spacing);
        const y = shelf.height / 2 + rowIndex * (height + spacing);
        shelf.position.set(x, y);
        this.addChild(shelf);

        this.shelves[rowIndex][shelfIndex] = shelf;
      }
    }
  }

  private initCats() {
    const { order } = GAME_CONFIG.gameField.cats;

    for (let rowIndex = 0; rowIndex < order.length; rowIndex++) {
      for (let catIndex = 0; catIndex < order[rowIndex].length; catIndex++) {
        const catColor = order[rowIndex][catIndex];
        const cat = new Cat(catColor);
        this.addChild(cat);

        const shelf = this.shelves[rowIndex][catIndex];
        if (shelf) {
          cat.setToShelf(shelf, false);
        }

        if (!this.cats[catColor]) {
          this.cats[catColor] = [];
        }

        this.cats[catColor].push(cat);
      }
    }
  }

  private listenSignals() {
    const eventManager = EventManager.getInstance();

    eventManager.on(GameEventType.CAT_CLICKED, ({ cat }) => {
      this.onCatClicked(cat);
    });
  }

  private async onCatClicked(cat: Cat): Promise<void> {
    const freeShelve = this.findFreeShelveForCat();

    if (freeShelve) {
      this.disableInput();
      this.setChildIndex(cat, this.children.length - 1);
      await cat.setToShelf(freeShelve);
      this.updateFilledShelvesWithCats();
    }

    this.enableInput();
    const isAllCatsAsleep = this.isAllCatsAsleep();
    if (isAllCatsAsleep) {
      EventManager.getInstance().emit(GameEventType.ALL_CATS_ASLEEP);
    }
  }

  private findFreeShelveForCat(): Shelf | null {
    for (const shelfRow of this.shelves) {
      for (const shelf of shelfRow) {
        if (shelf.isEmpty) {
          return shelf;
        }
      }
    }

    return null;
  }

  private updateFilledShelvesWithCats() {
    for (const key in this.cats) {
      const cats = this.cats[key];

      const isAllCatsPlacedCorrectly = cats.every(cat => {
        const shelf = cat.getShelf();
        return shelf && shelf.getColor() === cat.getColor();
      });

      if (isAllCatsPlacedCorrectly) {
        for (let i = 0; i < cats.length; i++) {
          const cat = cats[i];
          cat.setState(ECatState.SLEEP);
        }
      }
    }
  }

  private isAllCatsAsleep(): boolean {
    for (const key in this.cats) {
      const cats = this.cats[key];
      const isAllCatsAsleep = cats.every(cat => cat.getState() === ECatState.SLEEP);

      if (!isAllCatsAsleep) {
        return false;
      }
    }

    return true;
  }
}