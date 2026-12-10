import CanvasRenderer from '../CanvasRenderer.js';
import Vector2 from '../Vector2.js';
import RacetrackScene, { AnswerBoxSpawn } from './RacetrackScene.js';
import Grid from '../Grid.js';
import { werkwoordspelling } from '../questions/werkwoordspelling.js';
import { COLUMNS2, ROWS2, COLLISIONS2 } from '../data/CollisionDataTrack2.js';


export default class Racetrack2 extends RacetrackScene {
  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement) {
    super(boardSize, canvas, new Grid(COLUMNS2, ROWS2, COLLISIONS2));

    this.trackBackground = CanvasRenderer.loadNewImage('./assets/racetracks/race2.png');
    this.background = this.trackBackground;

    this.setCarStart(900, 250, 1.58);
    this.loadTriggers();

    this.setQuestionData(werkwoordspelling.normal);
  }

  private loadTriggers(): void {
    // Hardcoded from ./assets/racetracks/race2.json
    this.checkpoints = [
      { x: 1664, y: 512, width: 192, height: 64, index: 0 },
      { x: 1088, y: 1024, width: 64, height: 192, index: 1 },
      { x: 448, y: 896, width: 192, height: 64, index: 2 },
      { x: 64, y: 1024, width: 192, height: 64, index: 3 },
      { x: 64, y: 384, width: 192, height: 64, index: 4 }
    ];
    this.finish = { x: 960, y: 64, width: 64, height: 320 };
  }

  protected override createNewRace(): RacetrackScene {
    return new Racetrack2(this.boardSize, this.canvas);
  }

  /**
   * Puts the car at the pitstop exit of this track
   */
  public override moveCarToPitstopExit(): void {
    this.car.setStartPosition(this.canvas.width * 0.25, this.canvas.height * 0.1, 1.55);
  }

  protected override getAnswerBoxSpawns(): AnswerBoxSpawn[] {
    void this.boardSize; // Dummy to fix ES-Lint error

    return [
      { x: 70, y: 900, direction: 'horizontal' },
      { x: 1222, y: 950, direction: 'horizontal' },
      { x: 612, y: 198, direction: 'vertical' },
    ];
  }

  /**
   * Return the trackId for the highscores
   *
   * @returns race2
   */
  protected override getTrackId(): string {
    void this.boardSize; // Dummy to fix ES-Lint error

    return 'race2';
  }
}
