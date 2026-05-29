import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { 
  IonContent, 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonIcon,
  ModalController,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  pencilOutline, 
  trashOutline, 
  arrowUpOutline, 
  arrowDownOutline, 
  addOutline,
  searchOutline,
  funnelOutline
} from 'ionicons/icons';
import { InventarioService } from '../services/inventario.service';
import { Suministro } from '../models/suministro.model';
import { DashboardComponent } from '../components/dashboard/dashboard.component';
import { SuministroModalComponent } from '../components/suministro-modal/suministro-modal.component';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    IonContent, 
    IonHeader, 
    IonToolbar, 
    IonTitle, 
    IonIcon,
    DashboardComponent
  ],
})
export class HomePage {
  // Services & Controllers injections
  private inventarioService = inject(InventarioService);
  private modalCtrl = inject(ModalController);
  private alertCtrl = inject(AlertController);

  // Reference to global Math object for template checks
  Math = Math;

  // Search and Range sliders signals
  searchQuery = signal('');
  minStock = signal(0);
  maxPrice = signal(600);

  // Sorting signals (Defaults to ID ascending)
  sortField = signal<keyof Suministro>('id');
  sortDirection = signal<'asc' | 'desc'>('asc');

  // Custom Pagination signals
  currentPage = signal(1);
  itemsPerPage = signal(5);

  constructor() {
    // Register the ion-icons used in the templates
    addIcons({
      'pencil-outline': pencilOutline,
      'trash-outline': trashOutline,
      'arrow-up-outline': arrowUpOutline,
      'arrow-down-outline': arrowDownOutline,
      'add-outline': addOutline,
      'search-outline': searchOutline,
      'funnel-outline': funnelOutline
    });
  }

  // Pure reactive signal that calculates filters and sorting
  filteredAndSortedList = computed(() => {
    let list = this.inventarioService.suministros();
    const query = this.searchQuery().toLowerCase().trim();
    const stockMin = this.minStock();
    const priceMax = this.maxPrice();

    // 1. Text Search matching name, category, rank, or ID
    if (query) {
      list = list.filter(item => 
        item.id.toLowerCase().includes(query) ||
        item.nombre.toLowerCase().includes(query) ||
        item.categoria.toLowerCase().includes(query) ||
        item.rangoRequerido.toLowerCase().includes(query)
      );
    }
    
    // 2. Numerical range sliders
    list = list.filter(item => item.stock >= stockMin && item.precioUnitario <= priceMax);

    // 3. Sorting by column
    const field = this.sortField();
    const isAsc = this.sortDirection() === 'asc';

    list = [...list].sort((a, b) => {
      const valA = a[field];
      const valB = b[field];

      if (typeof valA === 'number' && typeof valB === 'number') {
        return isAsc ? valA - valB : valB - valA;
      }
      
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      
      return isAsc ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });

    return list;
  });

  // Slices the current page subset from the sorted list
  paginatedList = computed(() => {
    const list = this.filteredAndSortedList();
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return list.slice(start, end);
  });

  // Helper variables derived automatically from list lengths
  filteredCount = computed(() => this.filteredAndSortedList().length);
  totalPages = computed(() => Math.ceil(this.filteredCount() / this.itemsPerPage()));

  // Resets pagination on filter change
  onSearchInput(event: any) {
    this.searchQuery.set(event.target.value || '');
    this.currentPage.set(1);
  }

  onStockSlider(event: any) {
    this.minStock.set(Number(event.target.value));
    this.currentPage.set(1);
  }

  onPriceSlider(event: any) {
    this.maxPrice.set(Number(event.target.value));
    this.currentPage.set(1);
  }

  // Active sorting controller
  setSort(field: keyof Suministro) {
    if (this.sortField() === field) {
      this.sortDirection.update(dir => dir === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
    this.currentPage.set(1);
  }

  // Pagination navigation
  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
    }
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
    }
  }

  // Trackby identifier
  trackById(index: number, item: Suministro): string {
    return item.id;
  }

  // Modal triggering for registration and updates
  async openAddModal() {
    const modal = await this.modalCtrl.create({
      component: SuministroModalComponent
    });
    
    await modal.present();
    
    const { data, role } = await modal.onWillDismiss();
    if (role === 'confirm' && data) {
      this.inventarioService.addSuministro(data);
    }
  }

  async openEditModal(suministro: Suministro) {
    const modal = await this.modalCtrl.create({
      component: SuministroModalComponent,
      componentProps: { suministro }
    });
    
    await modal.present();
    
    const { data, role } = await modal.onWillDismiss();
    if (role === 'confirm' && data) {
      this.inventarioService.updateSuministro(data);
    }
  }

  // Ionic Alert prompt to confirm delete
  async deleteItem(id: string, nombre: string) {
    const alert = await this.alertCtrl.create({
      header: 'BAJA DE SUMINISTRO ANBU',
      message: `¿Confirma que desea retirar el activo "${nombre.toUpperCase()}" del registro oficial de armas? Esta acción no se puede deshacer.`,
      buttons: [
        {
          text: 'ABORTAR',
          role: 'cancel'
        },
        {
          text: 'DAR DE BAJA',
          role: 'destructive',
          handler: () => {
            this.inventarioService.deleteSuministro(id);
          }
        }
      ]
    });

    await alert.present();
  }

  // Excel report generation
  exportarExcel() {
    const list = this.filteredAndSortedList();
    
    const formattedData = list.map(s => ({
      'ID Activo': s.id,
      'Nombre del Activo': s.nombre,
      'Categoría': s.categoria,
      'Stock Existente': s.stock,
      'Precio Unitario (€)': s.precioUnitario,
      'Valorización Total (€)': s.stock * s.precioUnitario,
      'Rango Requerido': s.rangoRequerido,
      'Última Actualización': s.ultimaActualizacion
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventario ANBU');

    // Auto layout columns
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 25 },
      { wch: 15 },
      { wch: 15 },
      { wch: 18 },
      { wch: 22 },
      { wch: 15 },
      { wch: 20 }
    ];

    XLSX.writeFile(workbook, 'Reporte_Suministros_ANBU.xlsx');
  }

  // PDF report generation
  exportarPDF() {
    const doc = new jsPDF();
    const list = this.filteredAndSortedList();

    // Head Band Panel
    doc.setFillColor(17, 26, 46); // deep dark blue (#111a2e)
    doc.rect(0, 0, 210, 42, 'F');

    // Official Title Design
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('CENTRAL DE INTELIGENCIA ANBU', 14, 22);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(239, 68, 68); // Crimson Red
    doc.text('MANIFIESTO OFICIAL DE CONTROL DE SUMINISTROS DE CLASIFICACIÓN S', 14, 30);
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text(`IDENTIFICADOR MANIFIESTO: ANBU-MAN-REG-${Math.floor(1000 + Math.random() * 9000)}`, 14, 37);

    // Meta descriptions
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.text(`Fecha Emisión: ${new Date().toLocaleString()}`, 14, 49);
    doc.text(`Clasificación: SECRETO DE ESTADO / RESTRICCIÓN RANGO ANBU`, 14, 54);

    // Inject Table
    autoTable(doc, {
      startY: 59,
      head: [['ID', 'Nombre del Activo', 'Categoría', 'Stock', 'Precio (€)', 'Total (€)', 'Rango Ninja']],
      body: list.map(s => [
        s.id,
        s.nombre,
        s.categoria,
        s.stock,
        `${s.precioUnitario}€`,
        `${s.stock * s.precioUnitario}€`,
        s.rangoRequerido
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: [239, 68, 68], // Crimson Red
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 15 },
        1: { cellWidth: 45 },
        2: { cellWidth: 25 },
        3: { halign: 'right', cellWidth: 15 },
        4: { halign: 'right', cellWidth: 25 },
        5: { halign: 'right', cellWidth: 25 },
        6: { halign: 'center', cellWidth: 30 }
      },
      styles: {
        font: 'Helvetica',
        fontSize: 9,
        cellPadding: 3
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      }
    });

    // Summary data block
    const finalY = (doc as any).lastAutoTable.finalY + 12;
    doc.setFillColor(241, 245, 249);
    doc.rect(14, finalY, 182, 30, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('RESUMEN DE AUDITORÍA Y TELEMETRÍA:', 18, finalY + 8);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Total Activos Listados: ${list.length}`, 18, finalY + 17);
    doc.text(`Suma de Stock Actual: ${list.reduce((acc, s) => acc + s.stock, 0)}`, 18, finalY + 23);
    doc.text(`Valoración de Filtro: ${list.reduce((acc, s) => acc + (s.stock * s.precioUnitario), 0)}€`, 110, finalY + 17);
    doc.text(`Alertas Stock Crítico (<10): ${list.filter(s => s.stock < 10).length}`, 110, finalY + 23);

    doc.save('Manifiesto_Suministros_ANBU.pdf');
  }
}
