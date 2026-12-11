import Scene from './Scene.js';
import ScenePause from './ScenePause.js';
import ScenePitstop from './ScenePitstop.js';
import SceneFinish from './SceneFinish.js';
import RaceResult from '../data/RaceResult.js';
import Vector2 from '../Vector2.js';
import Stopwatch from '../Stopwatch.js';
import KeyListener from '../KeyListener.js';
import MouseListener from '../MouseListener.js';
import Car from '../Car.js';
import Answer from '../Answer.js';
import Grid from '../Grid.js';
import Question from '../Question.js';
import PlayerData from '../data/PlayerData.js';
import { AnswerBox } from '../data/Answerbox.js';
import Camera from '../Camera.js';
import CanvasRenderer from '../CanvasRenderer.js';

export type AnswerBoxSpawn = {
  x: number,
  y: number,
  direction: 'horizontal' | 'vertical';
};

export type QuestionData = {
  question: string,
  answers: string[];
  correct: number
};

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default abstract class RacetrackScene extends Scene {
  private laps: number = 0;

  private get maxLaps(): number {
    void this.boardSize; // Dummy to fix ES-Lint error

    return PlayerData.getMaxLaps();
  }

  protected pause: boolean;

  protected totalTime: number;

  protected pitstop: boolean;

  protected pitstops: number;

  protected camera: Camera;

  protected pitstopPenaltyTime: number;

  protected finished: boolean = false;

  protected stopwatch: Stopwatch = new Stopwatch();

  protected raceStarted: boolean = false;

  protected car: Car;

  protected question: Question;

  protected questionData: { question: string; answers: string[]; correct: number }[] = [];

  protected checkpoints: {
    x: number, y: number,
    width: number, height: number, index: number
  }[] = [];

  protected finish: { x: number, y: number, width: number, height: number } | null = null;

  protected passedCheckpoints: Set<number> = new Set();

  protected grid: Grid;

  protected trackBackground: HTMLImageElement = new Image();

  protected answerBoxes: AnswerBox[] = [];

  protected pauseButton: HTMLImageElement;

  protected pauseScale: number;

  protected showPauseButton: boolean = true;

  protected isPauseHover: boolean = false;

  protected pauseClicked: boolean = false;

  private lastMessage: string | null = null;

  private lastMessageTTL: number = 0; // seconds to show message

  private answerLocked: boolean = false; // prevent answering while waiting

  private effectTimer: number = 0; // seconds remaining for temporary effect

  private savedMaxSpeed: number = 0.16;

  private savedTurnSpeed: number = 4;

  private showCorrectAnswer: boolean = false;

  private correctAnswerIndex: number = -1;

  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement, grid: Grid) {
    super(boardSize, canvas);

    this.car = new Car();
    this.question = new Question();
    this.grid = grid;
    this.pause = false;
    this.pitstop = false;
    this.pitstops = 0;
    // All track images are 1920x1280
    this.camera = new Camera(canvas.width, canvas.height, 1920, 1280, 1.8);
    this.totalTime = 0;
    this.pitstopPenaltyTime = 0;

    this.pauseButton = CanvasRenderer.loadNewImage('./assets/buttons/pause.png');
    this.pauseScale = 0.8;

    this.createAnswerBoxes();
  }

  // Starts the timer when the player moves for the first time
  protected startRaceIfMoving(keyListener: KeyListener): void {
    const moving: boolean =
      keyListener.isKeyDown(KeyListener.KEY_LEFT) ||
      keyListener.isKeyDown(KeyListener.KEY_A) ||
      keyListener.isKeyDown(KeyListener.KEY_RIGHT) ||
      keyListener.isKeyDown(KeyListener.KEY_D) ||
      keyListener.isKeyDown(KeyListener.KEY_UP) ||
      keyListener.isKeyDown(KeyListener.KEY_W) ||
      keyListener.isKeyDown(KeyListener.KEY_DOWN) ||
      keyListener.isKeyDown(KeyListener.KEY_S);

    if (moving && !this.raceStarted) {
      this.stopwatch.start();
      this.raceStarted = true;
    }
  }

  // Processes the inputs for the car
  protected processCarInput(keyListener: KeyListener): void {
    this.car.movingLeft =
      keyListener.isKeyDown(KeyListener.KEY_LEFT) ||
      keyListener.isKeyDown(KeyListener.KEY_A);

    this.car.movingRight =
      keyListener.isKeyDown(KeyListener.KEY_RIGHT) ||
      keyListener.isKeyDown(KeyListener.KEY_D);

    this.car.movingUp =
      keyListener.isKeyDown(KeyListener.KEY_UP) ||
      keyListener.isKeyDown(KeyListener.KEY_W);

    this.car.movingDown =
      keyListener.isKeyDown(KeyListener.KEY_DOWN) ||
      keyListener.isKeyDown(KeyListener.KEY_S);
  }

  /**
   * Adds the laps
   * For adding a lap in a certain racetrack (for instance 1)
   * you'll need to code: racetrack1.addLap();
   */
  public addLap(): void {
    if (this.laps < this.maxLaps) {
      this.laps += 1;
    }
  }

  public getLaps(): number {
    return this.laps;
  }

  public getMaxLaps(): number {
    return this.maxLaps;
  }

  /**
   * Looks if the player is finished
   * @returns true or false, depends if the player is finished
   */
  public isFinished(): boolean {
    return this.laps >= this.maxLaps;
  }

  public getCar(): Car {
    return this.car;
  }

  private resetLaps(): void {
    this.laps = 0;
    this.raceStarted = false;
  }

  /**
   * Pauses the stopwatch
   */
  public pauseTimer(): void {
    this.stopwatch.pause();
  }

  /**
   * Resumes the stopwatch
   */
  public resumeTimer(): void {
    this.stopwatch.resume();
  }

  public getFormattedTime(): string {
    return this.stopwatch.getFormatted();
  }

  protected setCarStart(x: number, y: number, rotation: number): void {
    this.car.setStartPosition(x, y, rotation);
  }

  /**
   * checks for collisions with checkpoints and finish line
   */
  protected checkTriggers(): void {
    if (this.finished) {
      return;
    }

    const carPos: Vector2 = this.car.getPosition();
    const carSize: number = 32;

    // check checkpoints
    for (const checkpoint of this.checkpoints) {
      if (!this.passedCheckpoints.has(checkpoint.index) &&
        carPos.x < checkpoint.x + checkpoint.width &&
        carPos.x + carSize > checkpoint.x &&
        carPos.y < checkpoint.y + checkpoint.height &&
        carPos.y + carSize > checkpoint.y) {
        this.passedCheckpoints.add(checkpoint.index);
      }
    }

    // check finish
    if (this.finish &&
      carPos.x < this.finish.x + this.finish.width &&
      carPos.x + carSize > this.finish.x &&
      carPos.y < this.finish.y + this.finish.height &&
      carPos.y + carSize > this.finish.y) {
      // check if all checkpoints have been passed
      const allPassed: boolean = this.checkpoints.every((cp: {
        x: number, y: number,
        width: number, height: number, index: number
      }) => this.passedCheckpoints.has(cp.index));
      if (allPassed) {
        this.addLap();
        this.passedCheckpoints.clear(); //reset for next
      }
    }
  }

  // Resets the stopwatch, car position and lapcount when pressed
  public resetRace(): void {
    this.stopwatch.stop();
    this.stopwatch = new Stopwatch();

    this.resetLaps();
    this.passedCheckpoints.clear();
    this.raceStarted = false;

    this.car.resetPosition(this.canvas);
  }

  public getTrackBackground(): HTMLImageElement {
    return this.trackBackground;
  }

  protected abstract getTrackId(): string;

  protected abstract getAnswerBoxSpawns(): AnswerBoxSpawn[];

  // A fresh race on the same track, used by "race again" on the finish screen
  protected abstract createNewRace(): RacetrackScene;

  // Puts the car back on the track after a pitstop
  public abstract moveCarToPitstopExit(): void;

  /**
   * Processes the input
   *
   * @param keyListener the keylistener that is being used
   * @param mouseListener the mouselistener that is being used
   */
  public override processInput(keyListener: KeyListener,
    mouseListener: MouseListener
  ): void {
    this.processCarInput(keyListener);

    // Timer start
    this.startRaceIfMoving(keyListener);

    // Pause the race with ESC
    if (keyListener.keyPressed(KeyListener.KEY_ESC)) {
      this.pause = true;
    }

    // Update the pausebutton
    this.updatePauseButton(
      mouseListener.getMousePosition(),
      mouseListener.buttonPressed(MouseListener.BUTTON_LEFT)
    );
  }

  /**
   * Updates the race
   *
   * @param delta elapsed time
   */
  public override update(delta: number): void {
    if (this.finished) {
      return;
    }

    this.checkAnswerBoxes();

    this.checkTriggers(); //for the lapcount

    this.updateTimer(delta);

    if (this.pauseClicked) {
      this.pause = true;
      this.pauseClicked = false;
    }

    // Stopwatch stops when LapCount = 5
    if (this.isFinished() && !this.finished) {
      this.finished = true;
      this.stopwatch.stop();

      this.totalTime = this.stopwatch.getTime();
      PlayerData.submitTime(this.getTrackId(), this.totalTime);
    }

    this.car.update(delta, this.canvas, this.grid, this.answerBoxes);
    this.camera.follow(this.car.getPosition());

    this.updateAnswerFeedback(delta);
  }

  /**
   * Only runs the race clock. The pitstop uses this, because the clock keeps
   * running there while the car stands still.
   *
   * @param delta elapsed time
   */
  public updateTimer(delta: number): void {
    this.stopwatch.update(delta);
  }

  // Answers the question when the car drives through one of the answerboxes
  private checkAnswerBoxes(): void {
    if (this.answerLocked) {
      return;
    }

    if (this.car.getCollisionBox1()) {
      this.answerQuestion(0);
    }
    if (this.car.getCollisionBox2()) {
      this.answerQuestion(1);
    }
    if (this.car.getCollisionBox3()) {
      this.answerQuestion(2);
    }
  }

  // A right answer makes the car faster for a moment, a wrong one slower
  private answerQuestion(index: number): void {
    const correct: boolean = this.question.checkAnswerAt(index);
    this.lastMessage = correct ? 'Correct!' : 'Fout';
    this.lastMessageTTL = 2;
    this.answerLocked = true;
    this.effectTimer = 1.75;

    if (correct) {
      this.car.maxSpeed = this.savedMaxSpeed + 0.075;
      this.car.turnSpeed = this.savedTurnSpeed - 0.5;
    } else {
      this.showCorrectAnswer = true;
      this.correctAnswerIndex = this.question.getCorrectAnswerIndex();
      this.car.maxSpeed = this.savedMaxSpeed - 0.075;
      this.car.turnSpeed = this.savedTurnSpeed + 0.5;
    }
  }

  // Counts down the message and the speed effect, then asks the next question
  private updateAnswerFeedback(delta: number): void {
    if (this.lastMessageTTL > 0) {
      this.lastMessageTTL -= delta / 1000;
      if (this.lastMessageTTL <= 0) {
        this.lastMessage = null;
        this.lastMessageTTL = 0;
      }
    }

    if (this.effectTimer > 0) {
      this.effectTimer -= delta / 1000;
      if (this.effectTimer <= 0) {
        this.showCorrectAnswer = false;
        this.correctAnswerIndex = -1;
        this.car.maxSpeed = this.savedMaxSpeed;
        this.car.turnSpeed = this.savedTurnSpeed;

        this.loadRandomQuestion();
        this.question.setPosition(this.canvas.width / 2, 100);

        this.effectTimer = 0;
        this.answerLocked = false;
        this.lastMessage = null;
        this.lastMessageTTL = 0;
      }
    }
  }

  public override getNextScene(): Scene | null {
    if (this.pause) {
      this.pause = false;
      // The pause scene draws this race behind it, so the button must not look hovered
      this.isPauseHover = false;
      return new ScenePause(this.boardSize, this.canvas, this);
    }

    if (this.pitstop) {
      this.pitstop = false;
      this.pauseTimer();
      this.pitstops += 1;
      return new ScenePitstop(this.boardSize, this.canvas, this);
    }

    if (this.car.pitstopTriggered) {
      this.car.pitstopTriggered = false;
      this.pitstop = true;
    }

    if (this.car.getHealth().carIsLow()) {
      this.pitstop = true;
    }

    if (this.finished) {
      const raceResult: RaceResult = {
        totalTime: this.totalTime,
        pitstopCount: this.pitstops,
        pitstopPenaltyTime: this.pitstopPenaltyTime,
      };

      return new SceneFinish(
        this.boardSize,
        this.canvas,
        raceResult,
        () => this.createNewRace(),
        this.trackBackground,
        this.getTrackId()
      );
    }

    return null;
  }

  /**
   * Renders the track through the camera, and the HUD on top of it
   *
   * @param canvas the canvas it needs to be rendered on
   */
  public override render(canvas: HTMLCanvasElement): void {
    const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.save();
    this.camera.apply(ctx);

    // Renders the background
    ctx.drawImage(this.background, 0, 0);

    for (const box of this.answerBoxes) {
      CanvasRenderer.drawAnswerBox(
        canvas,
        box.x,
        box.y,
        box.width,
        box.height,
        'gold',
        `${box.index + 1}`,
        'white',
        '20px Arial'
      );
    }

    this.car.render(canvas);

    // After the restore everything is drawn on the screen instead of on the map
    ctx.restore();

    this.renderHud(ctx);
  }

  private renderHud(ctx: CanvasRenderingContext2D): void {
    this.question.draw(this.canvas);
    this.renderAnswerFeedback();
    this.renderPauseButton(ctx);
    this.renderLapcount();
    this.renderTimer();
    this.renderHealthBar(ctx);
  }

  // Shows correct or wrong, and the right answer after a wrong one
  private renderAnswerFeedback(): void {
    if (this.showCorrectAnswer && this.correctAnswerIndex !== -1) {
      const answer: Answer | undefined = this.question.getAnswerIndex(this.correctAnswerIndex);

      if (answer) {
        CanvasRenderer.writeText(
          this.canvas,
          `Juiste antwoord: ${answer.getText()}`,
          this.canvas.width / 2,
          220,
          'center',
          'Arial',
          22,
          '#4CAF50'
        );
      }
    }

    if (this.lastMessage) {
      CanvasRenderer.writeText(
        this.canvas,
        this.lastMessage,
        this.canvas.width / 2,
        60,
        'center',
        'Arial', 36,
        this.lastMessage === 'Correct!' ? 'green' : 'red'
      );
    }
  }

  private renderHealthBar(ctx: CanvasRenderingContext2D): void {
    const currentHealth: number = this.car.getHealth().getHealth();
    const maxHealth: number = 100;
    const healthWidth: number = 0.1 * (this.canvas.width);
    const healthHeight: number = 0.02 * (this.canvas.height);
    const posX: number = 0.90 * (this.canvas.width);
    const posY: number = 0.10 * (this.canvas.height);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(posX, posY, healthWidth, healthHeight);

    // if statements to check which healthbar and text
    if (currentHealth > 70) {
      ctx.fillStyle = '#4caf50';
      ctx.fillRect(posX, posY, currentHealth / maxHealth * healthWidth, healthHeight);
      CanvasRenderer.writeText(this.canvas, 'Je auto is heel!', posX + (0.05 * this.canvas.width), posY - (0.01 * this.canvas.height), 'center', 'Arial', 24, '#f5f5f5');
    }
    if (currentHealth < 70 && currentHealth > 43) {
      ctx.fillStyle = '#fbc02d';
      ctx.fillRect(posX, posY, currentHealth / maxHealth * healthWidth, healthHeight);
      CanvasRenderer.writeText(this.canvas, 'Je auto heeft lichte schade', posX + (0.03 * this.canvas.width), posY - (0.01 * this.canvas.height), 'center', 'Arial', 24, '#f5f5f5');
    }
    if (currentHealth < 43 && currentHealth > 20) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(posX, posY, currentHealth / maxHealth * healthWidth, healthHeight);
      CanvasRenderer.writeText(this.canvas, 'Je auto is bijna kapot, bereid je voor op de pitstop!', posX - (0.03 * this.canvas.width), posY - (0.01 * this.canvas.height), 'center', 'Arial', 24, '#f5f5f5');
    }
  }

  /**
   * Render the lapcount in the left corner of the screen
   */
  private renderLapcount(): void {
    const ctx: CanvasRenderingContext2D | null = this.canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = 'black';
    ctx.font = '30px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Laps: ${this.getLaps()} / ${this.getMaxLaps()}`, 25, 40);
  }

  /**
   * Render the stopwatch in the right corner of the screen
   */
  private renderTimer(): void {
    const ctx: CanvasRenderingContext2D | null = this.canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = 'black';
    ctx.font = '30px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(this.stopwatch.getFormatted(), this.canvas.width - 25, 40);
  }

  // Creates and renders the answerboxes
  protected createAnswerBoxes(): void {
    const boxWidth: number = 40;
    const boxHeight: number = 40;
    const spacing: number = 30;

    this.answerBoxes = [];

    for (const spawn of this.getAnswerBoxSpawns()) {
      for (let i: number = 0; i < 3; i++) {
        this.answerBoxes.push({
          x: spawn.direction === 'horizontal'
            ? spawn.x + i * (boxWidth + spacing)
            : spawn.x,
          y: spawn.direction === 'vertical'
            ? spawn.y + i * (boxHeight + spacing)
            : spawn.y,
          width: boxWidth,
          height: boxHeight,
          index: i,
        });
      }
    }
  }

  // Gets questiondata to ask said question
  public setQuestionData(data: QuestionData[]): void {
    this.questionData = data;
    this.loadRandomQuestion();
  }

  private loadRandomQuestion(): void {
    if (this.questionData.length > 0) {
      const randomIndex: number = Math.floor(Math.random() * this.questionData.length);
      const randomQuestion: QuestionData | undefined = this.questionData[randomIndex];

      if (randomQuestion) {
        this.question.loadFromData(randomQuestion);
      }
    }
  }

  /**
   ****** Pause button ******
   * Use and render the pause button in any scene
   ***
   * To scale the button: (this.pauseScale = ...)
   ***
   * In processInput: this.updatePauseButton(
   * mouseListener.getMousePosition(),
   * mouseListener.buttonPressed(MouseListener.BUTTON_LEFT)
   * );
   ***
   * In render: this.renderPauseButton(ctx);
   ***
   * In update:
   * if (this.pauseClicked) { this.pause = true; this.pauseClicked = false; }
   ***
   * @returns Rect
   */
  protected getPauseButtonRect(): Rect {
    const padding: number = 20;
    const width: number = this.pauseButton.width * this.pauseScale;
    const height: number = this.pauseButton.height * this.pauseScale;

    return {
      x: padding,
      y: this.canvas.height - height - padding,
      width,
      height,
    };
  }

  protected updatePauseButton(mouse: { x: number; y: number }, mousePressed: boolean): void {
    if (!this.showPauseButton) {
      return;
    }

    const rect: Rect = this.getPauseButtonRect();

    this.isPauseHover =
      mouse.x >= rect.x &&
      mouse.x <= rect.x + rect.width &&
      mouse.y >= rect.y &&
      mouse.y <= rect.y + rect.height;

    if (mousePressed && this.isPauseHover) {
      this.pauseClicked = true;
    }
  }

  /**
   * Render the pausebutton
   *
   * @param ctx canvasrenderingcontext2d
   * @returns /
   */
  protected renderPauseButton(ctx: CanvasRenderingContext2D): void {
    if (!this.showPauseButton) {
      return;
    }

    this.drawButton(ctx, this.pauseButton, this.getPauseButtonRect(), this.isPauseHover);
  }
}
