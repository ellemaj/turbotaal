import CanvasRenderer from '../CanvasRenderer.js';
import Vector2 from '../Vector2.js';
import RacetrackScene, { AnswerBoxSpawn } from './RacetrackScene.js';
import Grid from '../Grid.js';
import { verkleinwoorden } from '../questions/verkleinwoorden.js';
import { COLUMNS1, ROWS1, COLLISIONS1 } from '../data/CollisionDataTrack1.js';


export default class Racetrack1 extends RacetrackScene {
  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement) {
    super(boardSize, canvas, new Grid(COLUMNS1, ROWS1, COLLISIONS1));

    this.trackBackground = CanvasRenderer.loadNewImage('./assets/racetracks/race1.png');
    this.background = this.trackBackground;

    this.setCarStart(800, 925, -1.57);
    this.loadTriggers();

    this.setQuestionData(verkleinwoorden.normal);
  }

  private loadTriggers(): void {
    // Hardcoded from ./assets/racetracks/race1.json
    this.checkpoints = [
      { x: 128, y: 320, width: 256, height: 64, index: 0 },
      { x: 832, y: 320, width: 64, height: 256, index: 1 },
      { x: 1536, y: 64, width: 64, height: 256, index: 2 },
      { x: 1280, y: 768, width: 64, height: 320, index: 3 }
    ];
    this.finish = { x: 704, y: 832, width: 64, height: 384 };
  }

  protected override createNewRace(): RacetrackScene {
    return new Racetrack1(this.boardSize, this.canvas);
  }

  /**
   * Puts the car at the pitstop exit of this track
   */
  public override moveCarToPitstopExit(): void {
    this.car.setStartPosition(window.innerWidth * 0.20, window.innerHeight, -1.55);
  }

  protected override getAnswerBoxSpawns(): AnswerBoxSpawn[] {
    void this.boardSize; // Dummy to fix ES-Lint error

    return [
      { x: 160, y: 600, direction: 'horizontal' },
      { x: 1630, y: 375, direction: 'horizontal' },
    ];
  }

  /**
   * Return the trackId for the highscores
   *
   * @returns race1
   */
  protected override getTrackId(): string {
    void this.boardSize; // Dummy to fix ES-Lint error

    return 'race1';
  }
}
