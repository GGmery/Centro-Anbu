import { Component, ElementRef, OnInit, ViewChild, AfterViewInit, OnDestroy, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { InventarioService } from '../../services/inventario.service';
import { Suministro } from '../../models/suministro.model';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- KPI Section -->
    <div class="anbu-kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">STOCK TOTAL</span>
        <span class="kpi-value text-glow-purple">{{ stats().totalStock }}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">VALORACIÓN TOTAL</span>
        <span class="kpi-value text-glow-purple">{{ stats().totalValor | currency:'EUR':'symbol':'1.0-0' }}</span>
      </div>
      <div class="kpi-card text-glow-crimson" [class.alert-glow]="stats().bajoStock > 0">
        <span class="kpi-label">ALERTAS CRÍTICAS</span>
        <span class="kpi-value">{{ stats().bajoStock }}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">CATEGORÍA LÍDER</span>
        <span class="kpi-value text-glow-purple">{{ stats().categoriaPrincipal }}</span>
      </div>
    </div>

    <!-- Charts Grid (Radar & Doughnut) -->
    <div class="anbu-charts-middle-grid">
      <div class="chart-card">
        <h3>BALANCE DE OPERACIONES (RADAR)</h3>
        <div class="chart-container">
          <canvas #radarCanvas></canvas>
        </div>
      </div>
      <div class="chart-card">
        <h3>DISTRIBUCIÓN DE RECURSOS</h3>
        <div class="chart-container">
          <canvas #doughnutCanvas></canvas>
        </div>
      </div>
    </div>

    <!-- Bottom Chart (Bar) -->
    <div class="chart-card full-width-chart">
      <h3>STOCK POR CATEGORÍA</h3>
      <div class="chart-container-bar">
        <canvas #barCanvas></canvas>
      </div>
    </div>
  `,
  styles: [`
    /* KPI Styles */
    .anbu-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.2rem;
      margin-bottom: 1.5rem;
    }

    .kpi-card {
      background: #130f22;
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      padding: 1.2rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      transition: all 0.3s ease;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.15);
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      border-color: rgba(168, 85, 247, 0.2);
    }

    .kpi-label {
      font-size: 0.7rem;
      font-weight: 700;
      color: #94a3b8;
      letter-spacing: 1.5px;
      text-transform: uppercase;
    }

    .kpi-value {
      font-size: 1.8rem;
      font-weight: 800;
      color: #ffffff;
    }

    .text-glow-purple {
      text-shadow: 0 0 10px rgba(168, 85, 247, 0.4);
    }

    .text-glow-crimson {
      color: #ef4444;
    }

    .kpi-card.alert-glow {
      border: 1px solid rgba(239, 68, 68, 0.3);
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.1);
    }

    .kpi-card.alert-glow .kpi-value {
      color: #ef4444;
      text-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
    }

    /* Charts Grid */
    .anbu-charts-middle-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
      margin-bottom: 1.5rem;
    }

    @media (max-width: 768px) {
      .anbu-charts-middle-grid {
        grid-template-columns: 1fr;
      }
    }

    .chart-card {
      background: #130f22;
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      padding: 1.5rem;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.15);
    }

    .chart-card h3 {
      font-size: 0.85rem;
      font-weight: 800;
      color: #a855f7;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      margin-top: 0;
      margin-bottom: 1.2rem;
      text-align: center;
      text-shadow: 0 0 10px rgba(168, 85, 247, 0.2);
    }

    .chart-container {
      position: relative;
      height: 250px;
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .chart-container-bar {
      position: relative;
      height: 300px;
      width: 100%;
    }

    .full-width-chart {
      margin-bottom: 1.5rem;
    }
  `]
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
  private inventarioService = inject(InventarioService);

  @ViewChild('radarCanvas') radarCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('doughnutCanvas') doughnutCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('barCanvas') barCanvas!: ElementRef<HTMLCanvasElement>;

  private radarChart: Chart | null = null;
  private doughnutChart: Chart | null = null;
  private barChart: Chart | null = null;

  private isViewInitialized = false;

  // Expose statistics signal to template
  public stats = this.inventarioService.stats;

  constructor() {
    // Redraw charts reactively when supplies signal updates
    effect(() => {
      const list = this.inventarioService.suministros();
      if (this.isViewInitialized) {
        // Run asynchronously to allow template render
        setTimeout(() => this.updateCharts(list), 0);
      }
    });
  }

  ngAfterViewInit() {
    this.isViewInitialized = true;
    this.updateCharts(this.inventarioService.getSuministros());
  }

  ngOnDestroy() {
    this.destroyCharts();
  }

  private destroyCharts() {
    if (this.radarChart) {
      this.radarChart.destroy();
      this.radarChart = null;
    }
    if (this.doughnutChart) {
      this.doughnutChart.destroy();
      this.doughnutChart = null;
    }
    if (this.barChart) {
      this.barChart.destroy();
      this.barChart = null;
    }
  }

  private updateCharts(list: Suministro[]) {
    if (!this.isViewInitialized) return;

    // Categories definition
    const categories: ('Armamento' | 'Médico' | 'Sigilo' | 'Herramientas')[] = [
      'Armamento',
      'Médico',
      'Sigilo',
      'Herramientas'
    ];

    // Compute metrics per category
    const stockPerCategory = categories.map(cat => 
      list.filter(s => s.categoria === cat).reduce((sum, s) => sum + s.stock, 0)
    );

    const itemsCountPerCategory = categories.map(cat => 
      list.filter(s => s.categoria === cat).length
    );

    // Purple/Magenta toned color palette for a beautiful purple style
    const categoryColors = [
      '#a855f7', // Armamento - Purple
      '#c084fc', // Médico - Light Violet
      '#6366f1', // Sigilo - Indigo
      '#db2777'  // Herramientas - Magenta
    ];

    this.destroyCharts();

    // 1. Radar Chart (Balance de Operaciones)
    const ctxRadar = this.radarCanvas.nativeElement.getContext('2d');
    if (ctxRadar) {
      this.radarChart = new Chart(ctxRadar, {
        type: 'radar',
        data: {
          labels: categories,
          datasets: [{
            label: 'Balance de Arsenal',
            data: stockPerCategory,
            backgroundColor: 'rgba(168, 85, 247, 0.15)',
            borderColor: '#a855f7',
            borderWidth: 2,
            pointBackgroundColor: '#a855f7',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: '#a855f7'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            r: {
              angleLines: {
                color: 'rgba(255, 255, 255, 0.1)'
              },
              grid: {
                color: 'rgba(255, 255, 255, 0.1)'
              },
              pointLabels: {
                color: '#94a3b8',
                font: {
                  family: 'Montserrat, sans-serif',
                  size: 10,
                  weight: 'bold'
                }
              },
              ticks: {
                backdropColor: 'transparent',
                color: '#475569',
                display: false
              }
            }
          }
        }
      });
    }

    // 2. Doughnut Chart (Distribución de Recursos)
    const ctxDoughnut = this.doughnutCanvas.nativeElement.getContext('2d');
    if (ctxDoughnut) {
      this.doughnutChart = new Chart(ctxDoughnut, {
        type: 'doughnut',
        data: {
          labels: categories,
          datasets: [{
            data: itemsCountPerCategory,
            backgroundColor: categoryColors,
            borderColor: '#130f22',
            borderWidth: 2,
            hoverOffset: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: {
                color: '#94a3b8',
                font: {
                  family: 'Montserrat, sans-serif',
                  size: 9,
                  weight: 'bold'
                },
                padding: 15
              }
            }
          },
          cutout: '65%'
        }
      });
    }

    // 3. Bar Chart (Stock por Categoría)
    const ctxBar = this.barCanvas.nativeElement.getContext('2d');
    if (ctxBar) {
      this.barChart = new Chart(ctxBar, {
        type: 'bar',
        data: {
          labels: categories,
          datasets: [{
            data: stockPerCategory,
            backgroundColor: '#a855f7',
            borderColor: '#a855f7',
            borderWidth: 1,
            borderRadius: 4,
            barThickness: 50
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            x: {
              grid: {
                display: false
              },
              ticks: {
                color: '#94a3b8',
                font: {
                  family: 'Montserrat, sans-serif',
                  size: 10,
                  weight: 'bold'
                }
              }
            },
            y: {
              grid: {
                color: 'rgba(255, 255, 255, 0.05)'
              },
              ticks: {
                color: '#94a3b8',
                font: {
                  family: 'Montserrat, sans-serif',
                  size: 10
                }
              }
            }
          }
        }
      });
    }
  }
}
