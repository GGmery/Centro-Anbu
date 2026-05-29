import { Injectable, signal, computed } from '@angular/core';
import { Suministro, SUMINISTROS_MOCK } from '../models/suministro.model';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {
  private readonly STORAGE_KEY = 'anbu_suministros';
  
  // Writable signal that contains the list of supplies
  private suppliesSignal = signal<Suministro[]>([]);

  // Computed signal that other components can read
  public suministros = computed(() => this.suppliesSignal());

  // Computed statistics
  public stats = computed(() => {
    const list = this.suppliesSignal();
    if (list.length === 0) {
      return {
        totalStock: 0,
        totalValor: 0,
        bajoStock: 0,
        categoriaPrincipal: 'N/A'
      };
    }

    const totalStock = list.reduce((acc, s) => acc + s.stock, 0);
    const totalValor = list.reduce((acc, s) => acc + (s.stock * s.precioUnitario), 0);
    const bajoStock = list.filter(s => s.stock < 10).length;
    
    // Find the most frequent category
    const categories = list.map(s => s.categoria);
    const counts = categories.reduce((acc: Record<string, number>, val) => {
      acc[val] = (acc[val] || 0) + 1;
      return acc;
    }, {});
    
    const categoriaPrincipal = Object.keys(counts).reduce((a, b) => 
      counts[a] > counts[b] ? a : b, 'N/A'
    );

    return {
      totalStock,
      totalValor,
      bajoStock,
      categoriaPrincipal
    };
  });

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const rawData = localStorage.getItem(this.STORAGE_KEY);
    if (rawData) {
      try {
        this.suppliesSignal.set(JSON.parse(rawData));
      } catch (e) {
        console.error('Error parsing localStorage data, resetting to mock', e);
        this.suppliesSignal.set(SUMINISTROS_MOCK);
        this.saveToStorage();
      }
    } else {
      this.suppliesSignal.set(SUMINISTROS_MOCK);
      this.saveToStorage();
    }
  }

  private saveToStorage() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.suppliesSignal()));
  }

  getSuministros() {
    return this.suppliesSignal();
  }

  addSuministro(s: Omit<Suministro, 'id' | 'ultimaActualizacion'> & { id?: string }) {
    const list = this.suppliesSignal();
    const idSeed = s.id ? s.id.trim() : 'S' + String(list.length + 1).padStart(3, '0');
    
    // Ensure uniqueness
    let finalId = idSeed;
    let counter = 1;
    while (list.some(item => item.id.toLowerCase() === finalId.toLowerCase())) {
      finalId = `${idSeed}_${counter++}`;
    }

    const newItem: Suministro = {
      ...s,
      id: finalId,
      ultimaActualizacion: new Date().toISOString().split('T')[0]
    };

    this.suppliesSignal.update(curr => [...curr, newItem]);
    this.saveToStorage();
  }

  updateSuministro(updated: Suministro) {
    const updatedWithDate: Suministro = {
      ...updated,
      ultimaActualizacion: new Date().toISOString().split('T')[0]
    };
    this.suppliesSignal.update(list => list.map(item => item.id === updated.id ? updatedWithDate : item));
    this.saveToStorage();
  }

  deleteSuministro(id: string) {
    this.suppliesSignal.update(list => list.filter(item => item.id !== id));
    this.saveToStorage();
  }
}
