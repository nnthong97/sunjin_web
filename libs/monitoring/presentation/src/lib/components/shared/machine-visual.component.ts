import { NgSwitch, NgSwitchCase, NgSwitchDefault } from '@angular/common';
import { Component, input } from '@angular/core';
import { MachineAsset } from '@sunjin/monitoring/domain';

@Component({
  selector: 'sj-machine-visual',
  standalone: true,
  imports: [NgSwitch, NgSwitchCase, NgSwitchDefault],
  template: `
    <svg class="machine-visual" viewBox="0 0 160 120" role="img" [attr.aria-label]="asset()">
      <g [ngSwitch]="asset()">
        <g *ngSwitchCase="'storage'">
          <ellipse cx="58" cy="78" rx="30" ry="12" fill="#d8cbe7" />
          <rect x="28" y="36" width="60" height="42" rx="4" fill="#f2e8f4" />
          <ellipse cx="58" cy="36" rx="30" ry="12" fill="#fff6ff" />
          <rect x="88" y="30" width="30" height="62" fill="#efe4f3" />
          <ellipse cx="103" cy="30" rx="15" ry="8" fill="#fff6ff" />
          <path d="M88 92h30M118 30v62M98 94l-20 17M90 96l-19 15" stroke="#b7a8cc" stroke-width="4" />
          <path d="M31 88l-16 8 24 10 17-9z" fill="#0f8d86" />
        </g>
        <g *ngSwitchCase="'grinding'">
          <path d="M30 55l60-30 45 24-61 32z" fill="#4cbbb4" />
          <path d="M30 55v35l44 25V81z" fill="#12706e" />
          <path d="M74 81l61-32v35l-61 31z" fill="#0b5b5c" />
          <circle cx="51" cy="88" r="14" fill="#224d55" />
          <circle cx="108" cy="74" r="12" fill="#224d55" />
          <path d="M54 46c18-10 41-10 59-2-15 10-37 14-59 2z" fill="#d9df3f" />
        </g>
        <g *ngSwitchCase="'coarse-mixing'">
          <ellipse cx="50" cy="55" rx="30" ry="15" fill="#ece6f1" />
          <rect x="20" y="55" width="60" height="28" fill="#d6cae7" />
          <ellipse cx="50" cy="83" rx="30" ry="15" fill="#f5ed96" />
          <ellipse cx="104" cy="70" rx="28" ry="13" fill="#ece6f1" />
          <rect x="76" y="70" width="56" height="26" fill="#d6cae7" />
          <ellipse cx="104" cy="96" rx="28" ry="13" fill="#fff8eb" />
          <path d="M103 96h38v17h-38z" fill="#167d78" />
        </g>
        <g *ngSwitchCase="'fine-mixing'">
          <path d="M37 42h22l8 18v37H29V60z" fill="#e9dced" />
          <path d="M67 70h58v31H67z" fill="#efe5f1" />
          <ellipse cx="125" cy="86" rx="12" ry="16" fill="#d7cbe3" />
          <path d="M72 102c0 12-10 10-10 24M88 102c0 12-10 10-10 24M104 102c0 12-10 10-10 24" stroke="#c8bad9" stroke-width="5" />
          <path d="M35 98h36v17H35z" fill="#167d78" />
        </g>
        <g *ngSwitchCase="'packing'">
          <path d="M30 40h45l20 12v50H30z" fill="#ece4ef" />
          <path d="M75 40l20 12H75z" fill="#c5b8d3" />
          <path d="M74 72h74v27H74z" fill="#2b1e1f" />
          <path d="M74 99h74l-18 13H55z" fill="#5c4c55" />
          <path d="M36 50h29v36H36z" fill="#fff" />
        </g>
        <g *ngSwitchCase="'steam-press'">
          <path d="M24 62l58-34 54 30-58 35z" fill="#f6e9f4" />
          <path d="M24 62v30l54 30V93z" fill="#c9bed9" />
          <path d="M78 93l58-35v30l-58 34z" fill="#eee4f1" />
          <path d="M42 76h48v12H42z" fill="#667380" />
          <circle cx="86" cy="58" r="7" fill="#42b8ae" />
          <path d="M38 55l14-8 15 8-15 9z" fill="#0d8d86" />
          <path d="M55 42l13 8-13 8-13-8z" fill="#f6de42" />
          <path d="M110 82h18v21h-18z" fill="#fff" />
          <path d="M110 98l18-10" stroke="#f8cc20" stroke-width="4" />
        </g>
        <g *ngSwitchCase="'cooler'">
          <path d="M38 36l70-22 31 21-71 25z" fill="#f6eaf5" />
          <path d="M38 36v58l30 22V60z" fill="#b9accd" />
          <path d="M68 60l71-25v58l-71 23z" fill="#eee5f0" />
          <circle cx="103" cy="76" r="27" fill="#312d34" />
          <circle cx="103" cy="76" r="22" fill="#f9f4fa" />
          <path d="M103 54v44M81 76h44M87 60l32 32M119 60L87 92" stroke="#9b90a6" stroke-width="3" />
        </g>
        <g *ngSwitchDefault>
          <path d="M34 70l50-42 44 26-51 44z" fill="#59b7af" />
          <path d="M34 70v31l43 24V98z" fill="#0f706e" />
          <path d="M77 98l51-44v32l-51 39z" fill="#155e62" />
          <path d="M72 31l21-12 28 17-22 13z" fill="#eee6f1" />
          <path d="M85 34v24l14 8V49z" fill="#c8bdd8" />
          <circle cx="45" cy="94" r="16" fill="#174f56" />
          <path d="M91 75h35v17H91z" fill="#fff590" />
        </g>
      </g>
    </svg>
  `
})
export class MachineVisualComponent {
  readonly asset = input.required<MachineAsset>();
}
