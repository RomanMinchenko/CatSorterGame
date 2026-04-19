interface CooldownTask {
  duration: number;
  remaining: number;
  callback: () => void;
}

export default class CooldownManager {
  private tasks: Set<CooldownTask>;

  constructor() {
    this.tasks = new Set();
  }

  public add(seconds: number, callback: () => void) {
    this.tasks.add({
      duration: seconds,
      remaining: seconds,
      callback: callback
    });
  }

  public update(deltaMS: number) {
    const deltaSec = deltaMS / 1000;

    for (let task of this.tasks) {
      task.remaining -= deltaSec;

      if (task.remaining <= 0) {
        task.callback();
        task.remaining = task.duration;
      }
    }
  }
}
