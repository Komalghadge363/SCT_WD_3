import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  board: string[] = Array(9).fill('');
  currentPlayer: 'X' | 'O' = 'X';
  mode: 'pvp' | 'cpu' = 'pvp';
  winner: string | null = null;
  gameOver = false;
  winningIndices: number[] = [];
  darkMode = false;
  animatingIndex: number | null = null;

  private playSound(kind: 'place' | 'win' | 'draw' | 'toggle') {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);

      switch (kind) {
        case 'place': o.frequency.value = 880; g.gain.value = 0.02; o.type = 'sine'; break;
        case 'win': o.frequency.value = 520; g.gain.value = 0.05; o.type = 'triangle'; break;
        case 'draw': o.frequency.value = 320; g.gain.value = 0.04; o.type = 'square'; break;
        case 'toggle': o.frequency.value = 1000; g.gain.value = 0.03; o.type = 'sine'; break;
      }

      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      setTimeout(() => { o.stop(); ctx.close(); }, 160);
    } catch {}
  }

  selectMode(m: 'pvp' | 'cpu') {
    if (this.mode === m) return;
    this.mode = m;
    this.resetGame();
    this.playSound('toggle');
  }

  toggleDark() {
    this.darkMode = !this.darkMode;
    this.playSound('toggle');
  }

  handleClick(index: number) {
    if (this.gameOver || this.board[index] !== '') return;
    if (this.mode === 'cpu' && this.currentPlayer === 'O') return;

    this.placeMark(index, this.currentPlayer);
    this.playSound('place');

    if (this.checkEndGame()) return;

    this.togglePlayer();

    if (this.mode === 'cpu' && this.currentPlayer === 'O' && !this.gameOver) {
      setTimeout(() => {
        const aiIndex = this.getAIMove();
        if (aiIndex != null) {
          this.placeMark(aiIndex, 'O');
          this.playSound('place');
          if (this.checkEndGame()) return;
          this.togglePlayer();
        }
      }, 400);
    }
  }

  placeMark(index: number, player: 'X' | 'O') {
    this.board[index] = player;
    this.animatingIndex = index;
    setTimeout(() => this.animatingIndex = null, 350);
  }

  togglePlayer() { this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X'; }

  checkEndGame(): boolean {
    const win = this.checkWinner();
    if (win) { this.finishGame(win); return true; }
    if (this.board.every(c => c !== '')) { this.drawGame(); return true; }
    return false;
  }

  finishGame(winIndices: number[]) {
    this.winner = `Winner: ${this.board[winIndices[0]]}`;
    this.winningIndices = winIndices;
    this.gameOver = true;
    this.playSound('win');
  }

  drawGame() {
    this.winner = 'Match Draw!';
    this.gameOver = true;
    this.playSound('draw');
  }

  checkWinner(): number[] | null {
    const patterns = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];
    for (const p of patterns) {
      const [a,b,c] = p;
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) return p;
    }
    return null;
  }

  resetGame() {
    this.board = Array(9).fill('');
    this.currentPlayer = 'X';
    this.winner = null;
    this.gameOver = false;
    this.winningIndices = [];
    this.animatingIndex = null;
  }

  getAIMove(): number | null {
    const available = this.board.map((v,i) => v===''?i:-1).filter(i=>i!==-1) as number[];
    if (!available.length) return null;

    const patterns = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];

    const findCritical = (p: string): number|null => {
      for (const pattern of patterns) {
        const [a,b,c] = pattern;
        const values = [this.board[a], this.board[b], this.board[c]];
        if (values.filter(v=>v===p).length===2 && values.filter(v=>v==='').length===1) {
          return pattern[values.indexOf('')];
        }
      }
      return null;
    };

    return findCritical('O') ?? findCritical('X') ?? (this.board[4]===''?4:null) 
           ?? [0,2,6,8].filter(i=>this.board[i]==='')[0] 
           ?? [1,3,5,7].filter(i=>this.board[i]==='')[0] 
           ?? available[0];
  }
}
