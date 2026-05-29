import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonContent, 
  IonButton, 
  IonButtons,
  ModalController
} from '@ionic/angular/standalone';
import { Suministro } from '../../models/suministro.model';

@Component({
  selector: 'app-suministro-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonButtons
  ],
  template: `
    <ion-header class="anbu-header">
      <ion-toolbar>
        <ion-title>{{ isEditMode ? 'EDITAR SUMINISTRO ANBU' : 'NUEVO ACTIVO ANBU' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cancelar()" class="cancel-btn">X</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="anbu-modal-content">
      <form [formGroup]="suministroForm" (ngSubmit)="guardar()" class="anbu-form">
        
        <div class="form-group" *ngIf="!isEditMode">
          <label for="id">CÓDIGO IDENTIFICADOR</label>
          <input id="id" type="text" formControlName="id" placeholder="Ej: S008 (Opcional, se autogenera)" />
          <span class="error-msg" *ngIf="suministroForm.get('id')?.invalid && suministroForm.get('id')?.touched">
            El ID debe empezar por S y seguir con números (ej: S008).
          </span>
        </div>

        <div class="form-group">
          <label for="nombre">NOMBRE DEL ACTIVO</label>
          <input id="nombre" type="text" formControlName="nombre" placeholder="Ej: Kunai de Viento" />
          <span class="error-msg" *ngIf="suministroForm.get('nombre')?.invalid && suministroForm.get('nombre')?.touched">
            El nombre es requerido (mínimo 3 letras).
          </span>
        </div>

        <div class="form-group">
          <label for="categoria">CATEGORÍA</label>
          <select id="categoria" formControlName="categoria">
            <option value="" disabled selected>Selecciona categoría...</option>
            <option value="Armamento">Armamento</option>
            <option value="Médico">Médico</option>
            <option value="Sigilo">Sigilo</option>
            <option value="Herramientas">Herramientas</option>
          </select>
          <span class="error-msg" *ngIf="suministroForm.get('categoria')?.invalid && suministroForm.get('categoria')?.touched">
            Selecciona una categoría válida.
          </span>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="stock">STOCK DISPONIBLE</label>
            <input id="stock" type="number" formControlName="stock" min="0" placeholder="Ej: 100" />
            <span class="error-msg" *ngIf="suministroForm.get('stock')?.invalid && suministroForm.get('stock')?.touched">
              Debe ser un número positivo (mínimo 0).
            </span>
          </div>

          <div class="form-group">
            <label for="precioUnitario">PRECIO UNITARIO (€)</label>
            <input id="precioUnitario" type="number" formControlName="precioUnitario" min="0" placeholder="Ej: 80" />
            <span class="error-msg" *ngIf="suministroForm.get('precioUnitario')?.invalid && suministroForm.get('precioUnitario')?.touched">
              Debe ser un precio válido (mínimo 0).
            </span>
          </div>
        </div>

        <div class="form-group">
          <label for="rangoRequerido">RANGO REQUERIDO</label>
          <select id="rangoRequerido" formControlName="rangoRequerido">
            <option value="" disabled selected>Selecciona rango mínimo...</option>
            <option value="Genin">Genin</option>
            <option value="Chunin">Chunin</option>
            <option value="Jonin">Jonin</option>
            <option value="Anbu">Anbu</option>
          </select>
          <span class="error-msg" *ngIf="suministroForm.get('rangoRequerido')?.invalid && suministroForm.get('rangoRequerido')?.touched">
            Selecciona un rango mínimo requerido.
          </span>
        </div>

        <div class="action-buttons">
          <button type="button" class="btn btn-secundario" (click)="cancelar()">ABORTAR</button>
          <button type="submit" class="btn btn-primario" [disabled]="suministroForm.invalid">
            {{ isEditMode ? 'CONFIRMAR CAMBIOS' : 'REGISTRAR ACTIVO' }}
          </button>
        </div>
      </form>
    </ion-content>
  `,
  styles: [`
    ion-toolbar {
      --background: #130f22;
      --color: #ffffff;
      --border-color: rgba(255, 255, 255, 0.05);
      border-bottom: 2px solid #a855f7;
    }

    ion-title {
      font-weight: 800;
      letter-spacing: 2px;
      color: #ffffff;
      text-shadow: 0 0 10px rgba(168, 85, 247, 0.3);
      font-size: 1.1rem;
      text-align: center;
    }

    .cancel-btn {
      --color: #a855f7;
      font-weight: bold;
      font-size: 1.2rem;
    }

    .anbu-modal-content {
      --background: #090611;
      --color: #ffffff;
      padding: 1.5rem;
    }

    .anbu-form {
      display: flex;
      flex-direction: column;
      gap: 1.2rem;
      padding: 1rem 0;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    label {
      font-size: 0.75rem;
      font-weight: 700;
      color: #94a3b8;
      letter-spacing: 1.5px;
      text-transform: uppercase;
    }

    input, select {
      background: #19122b;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      padding: 0.8rem;
      color: #ffffff;
      font-size: 0.95rem;
      outline: none;
      transition: all 0.3s ease;
    }

    input:focus, select:focus {
      border-color: #a855f7;
      box-shadow: 0 0 10px rgba(168, 85, 247, 0.2);
    }

    select option {
      background: #19122b;
      color: #ffffff;
    }

    .error-msg {
      color: #ef4444;
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.5px;
      margin-top: 0.1rem;
    }

    .action-buttons {
      display: flex;
      gap: 1rem;
      margin-top: 1rem;
    }

    .btn {
      flex: 1;
      padding: 0.9rem;
      border-radius: 6px;
      font-weight: 800;
      font-size: 0.85rem;
      letter-spacing: 1.5px;
      cursor: pointer;
      transition: all 0.3s ease;
      text-transform: uppercase;
      border: none;
    }

    .btn-primario {
      background: #a855f7;
      color: #090611;
      box-shadow: 0 4px 15px rgba(168, 85, 247, 0.3);
    }

    .btn-primario:hover:not(:disabled) {
      background: #9333ea;
      box-shadow: 0 4px 20px rgba(168, 85, 247, 0.5);
    }

    .btn-primario:disabled {
      background: #19122b;
      color: #475569;
      box-shadow: none;
      cursor: not-allowed;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .btn-secundario {
      background: transparent;
      border: 1px solid #ef4444;
      color: #ef4444;
    }

    .btn-secundario:hover {
      background: rgba(239, 68, 68, 0.1);
      box-shadow: 0 4px 15px rgba(239, 68, 68, 0.2);
    }
  `]
})
export class SuministroModalComponent implements OnInit {
  @Input() suministro?: Suministro;
  
  suministroForm!: FormGroup;
  isEditMode = false;

  constructor(
    private fb: FormBuilder,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {
    this.isEditMode = !!this.suministro;

    this.suministroForm = this.fb.group({
      id: [
        this.suministro?.id || '',
        !this.isEditMode ? [Validators.pattern(/^S\d+$/)] : []
      ],
      nombre: [
        this.suministro?.nombre || '', 
        [Validators.required, Validators.minLength(3)]
      ],
      categoria: [
        this.suministro?.categoria || '', 
        [Validators.required]
      ],
      stock: [
        this.suministro?.stock ?? 0, 
        [Validators.required, Validators.min(0)]
      ],
      precioUnitario: [
        this.suministro?.precioUnitario ?? 0, 
        [Validators.required, Validators.min(0)]
      ],
      rangoRequerido: [
        this.suministro?.rangoRequerido || '', 
        [Validators.required]
      ]
    });
  }

  cancelar() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  guardar() {
    if (this.suministroForm.valid) {
      const data = this.suministroForm.value;
      if (this.isEditMode && this.suministro) {
        data.id = this.suministro.id; // ensure ID isn't changed
      } else {
        if (!data.id) {
          delete data.id; // auto-generate
        }
      }
      this.modalCtrl.dismiss(data, 'confirm');
    }
  }
}
