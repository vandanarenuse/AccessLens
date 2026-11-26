import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccessLensService, HasPermissionDirective } from 'accesslens';

@Component({
  selector: 'app-dashboard-screen',
  standalone: true,
  imports: [CommonModule, RouterLink, HasPermissionDirective],
  template: `
    <div class="dashboard-container">
      <!-- Upper Section: Asymmetric 3-Column Layout -->
      <div class="upper-grid">
        <!-- Column 1: 2x2 Compact Metric Cards Grid -->
        <div class="metric-cards-2x2">
          <!-- Card 1: Total Users -->
          <div class="card metric-card">
            <div class="card-header-mini">
              <span class="metric-title">Total Users</span>
              <span class="dots-menu">⋮</span>
            </div>
            <div class="metric-body-row">
              <div class="metric-text-group">
                <span class="metric-number">124,563</span>
                <span class="metric-trend trend-up">↑ 92.4% Avg</span>
              </div>
              <!-- Mini Bar Chart -->
              <div class="mini-chart mini-bars" aria-hidden="true">
                <span class="bar bar-1"></span>
                <span class="bar bar-2"></span>
                <span class="bar bar-3"></span>
                <span class="bar bar-4 bar-active"></span>
                <span class="bar bar-5"></span>
              </div>
            </div>
          </div>

          <!-- Card 2: Access Requests -->
          <div class="card metric-card">
            <div class="card-header-mini">
              <span class="metric-title">Access Requests</span>
              <span class="dots-menu">⋮</span>
            </div>
            <div class="metric-body-row">
              <div class="metric-text-group">
                <span class="metric-number">18,425</span>
                <span class="metric-trend trend-amber">↑ 60.2% Avg</span>
              </div>
              <!-- Mini Line Wave SVG -->
              <div class="mini-chart mini-wave" aria-hidden="true">
                <svg viewBox="0 0 70 30" class="wave-svg">
                  <path
                    d="M 2 24 Q 15 5 28 20 T 52 10 T 68 18"
                    fill="none"
                    stroke="#8b5cf6"
                    stroke-width="2.5"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          <!-- Card 3: Permission Coverage -->
          <div class="card metric-card">
            <div class="card-header-mini">
              <span class="metric-title">Permission Coverage</span>
              <span class="dots-menu">⋮</span>
            </div>
            <div class="metric-body-row">
              <div class="metric-text-group">
                <span class="metric-number">35.5%</span>
                <span class="metric-trend trend-down">↓ 09.4% Avg</span>
              </div>
              <!-- Mini Progress Ring -->
              <div class="mini-chart mini-ring" aria-hidden="true">
                <svg viewBox="0 0 36 36" class="circular-chart">
                  <path
                    class="circle-bg"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    class="circle"
                    stroke-dasharray="35.5, 100"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <text x="18" y="20.5" class="percentage">35.5%</text>
                </svg>
              </div>
            </div>
          </div>

          <!-- Card 4: Active Grants -->
          <div class="card metric-card">
            <div class="card-header-mini">
              <span class="metric-title">Active Grants</span>
              <span class="live-signal-badge" title="Live in-memory AccessLens Signal Store">● Live Signal</span>
            </div>
            <div class="metric-body-row">
              <div class="metric-text-group">
                <span class="metric-number">{{ heldCount() > 0 ? '58,426' : '0' }}</span>
                <span class="metric-trend trend-up">↘ {{ heldCount() }} Tokens Held</span>
              </div>
              <!-- Mini Bar Chart -->
              <div class="mini-chart mini-bars-purple" aria-hidden="true">
                <span class="bar-p bar-p-1"></span>
                <span class="bar-p bar-p-2"></span>
                <span class="bar-p bar-p-3 bar-p-active"></span>
                <span class="bar-p bar-p-4"></span>
                <span class="bar-p bar-p-5 bar-p-active"></span>
                <span class="bar-p bar-p-6"></span>
              </div>
            </div>
          </div>
        </div>

        <!-- Column 2: Taller Delivery / Evaluation Status Card -->
        <div class="card status-card">
          <div class="card-header-row">
            <div class="header-icon-group">
              <span class="icon-circle icon-circle-blue">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </span>
              <div>
                <h3 class="card-title">Evaluation Status</h3>
                <span class="card-subtitle">Live evaluation performance</span>
              </div>
            </div>
            <span class="pill-dropdown">Weekly <span>▾</span></span>
          </div>

          <!-- Segmented Progress Bar -->
          <div class="stacked-bar-container">
            <div class="stacked-labels">
              <span class="lbl lbl-1">25%</span>
              <span class="lbl lbl-2">45%</span>
              <span class="lbl lbl-3">15%</span>
              <span class="lbl lbl-4">15%</span>
            </div>
            <div class="stacked-bar">
              <span class="seg seg-blue" style="width: 25%"></span>
              <span class="seg seg-green" style="width: 45%"></span>
              <span class="seg seg-yellow" style="width: 15%"></span>
              <span class="seg seg-red" style="width: 15%"></span>
            </div>
          </div>

          <!-- Status Counts List -->
          <div class="status-items-list">
            <div class="status-item">
              <div class="dot-label">
                <span class="dot dot-blue"></span>
                <span>Evaluated (Granted)</span>
              </div>
              <strong class="status-val">1253</strong>
            </div>
            <div class="status-item">
              <div class="dot-label">
                <span class="dot dot-green"></span>
                <span>Signal State Cache</span>
              </div>
              <strong class="status-val">859</strong>
            </div>
            <div class="status-item">
              <div class="dot-label">
                <span class="dot dot-yellow"></span>
                <span>Strategy ANY Matched</span>
              </div>
              <strong class="status-val">320</strong>
            </div>
            <div class="status-item">
              <div class="dot-label">
                <span class="dot dot-red"></span>
                <span>Fail-Closed Denied</span>
              </div>
              <strong class="status-val">320</strong>
            </div>
          </div>
        </div>

        <!-- Column 3: Returning Clients / Security Health Card -->
        <div class="card health-card">
          <div class="card-header-row">
            <div class="header-icon-group">
              <span class="icon-circle icon-circle-pink">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e11d48" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </span>
              <div>
                <h3 class="card-title">Security Health</h3>
                <span class="card-subtitle">Role verification score</span>
              </div>
            </div>
            <span class="dots-menu">⋮</span>
          </div>

          <div class="health-center-stat">
            <span class="health-percentage">85%</span>
            <span class="health-trend">↑ +5.2% from last month</span>
          </div>

          <!-- Smooth Area Wave Chart at Bottom -->
          <div class="health-wave-container" aria-hidden="true">
            <svg viewBox="0 0 240 70" preserveAspectRatio="none" class="area-wave-svg">
              <defs>
                <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.25"/>
                  <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.0"/>
                </linearGradient>
              </defs>
              <path
                d="M 0 50 Q 30 10 60 40 T 120 20 T 180 50 T 240 15 L 240 70 L 0 70 Z"
                fill="url(#purpleGradient)"
              />
              <path
                d="M 0 50 Q 30 10 60 40 T 120 20 T 180 50 T 240 15"
                fill="none"
                stroke="#8b5cf6"
                stroke-width="2.5"
              />
            </svg>
          </div>
        </div>
      </div>

      <!-- Lower Section: Asymmetric 3-Column Layout -->
      <div class="lower-grid">
        <!-- Lower Card 1: Large Overview Multi-Line Chart (Sales Overview) -->
        <div class="card overview-chart-card">
          <div class="card-header-row">
            <div class="header-icon-group">
              <span class="icon-circle icon-circle-green">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2">
                  <line x1="18" y1="20" x2="18" y2="10"></line>
                  <line x1="12" y1="20" x2="12" y2="4"></line>
                  <line x1="6" y1="20" x2="6" y2="14"></line>
                </svg>
              </span>
              <div>
                <h3 class="card-title">Permission Activity Overview</h3>
                <span class="card-subtitle">Real-time authorization checks and policy evaluations over time.</span>
              </div>
            </div>
            <span class="pill-dropdown">This Week <span>▾</span></span>
          </div>

          <div class="overview-chart-body">
            <!-- Left Side Mini Stat Pill Boxes -->
            <div class="overview-stat-boxes">
              <div class="stat-pill-box box-blue">
                <strong class="stat-box-val">5,458</strong>
                <span class="stat-box-lbl">Evaluations</span>
              </div>
              <div class="stat-pill-box box-yellow">
                <strong class="stat-box-val">1,254</strong>
                <span class="stat-box-lbl">Active Grants</span>
              </div>
            </div>

            <!-- Right Multi-Line Chart SVG -->
            <div class="multi-line-chart-area" aria-hidden="true">
              <div class="y-axis-labels">
                <span>100</span>
                <span>80</span>
                <span>60</span>
                <span>40</span>
              </div>
              <svg viewBox="0 0 340 120" preserveAspectRatio="none" class="lines-svg">
                <!-- Dotted horizontal grid lines -->
                <line x1="0" y1="10" x2="340" y2="10" stroke="#f1f5f9" stroke-dasharray="3,3" />
                <line x1="0" y1="45" x2="340" y2="45" stroke="#f1f5f9" stroke-dasharray="3,3" />
                <line x1="0" y1="80" x2="340" y2="80" stroke="#f1f5f9" stroke-dasharray="3,3" />
                <line x1="0" y1="115" x2="340" y2="115" stroke="#f1f5f9" stroke-dasharray="3,3" />

                <!-- Vertical dashed marker line -->
                <line x1="145" y1="5" x2="145" y2="115" stroke="#38bdf8" stroke-dasharray="4,4" stroke-width="1.5" />

                <!-- Purple Curve -->
                <path
                  d="M 0 75 Q 40 75 75 90 T 145 50 T 210 65 T 275 80 T 340 30"
                  fill="none"
                  stroke="#7c3aed"
                  stroke-width="2.5"
                />
                <!-- Dot on purple curve -->
                <circle cx="145" cy="50" r="4.5" fill="#7c3aed" stroke="#ffffff" stroke-width="2" />

                <!-- Yellow/Gold Curve -->
                <path
                  d="M 0 100 Q 40 110 75 60 T 145 85 T 210 70 T 275 35 T 340 35"
                  fill="none"
                  stroke="#eab308"
                  stroke-width="2.5"
                />
                <!-- Dot on yellow curve -->
                <circle cx="145" cy="85" r="4.5" fill="#eab308" stroke="#ffffff" stroke-width="2" />
              </svg>
            </div>
          </div>
        </div>

        <!-- Lower Card 2: Order Summary / Access Decisions Doughnut -->
        <div class="card summary-doughnut-card">
          <div class="card-header-row">
            <div class="header-icon-group">
              <span class="icon-circle icon-circle-cyan">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
              </span>
              <div>
                <h3 class="card-title">Access Decisions</h3>
                <span class="card-subtitle">Decisions overview snapshot</span>
              </div>
            </div>
            <span class="dots-menu">⋮</span>
          </div>

          <div class="doughnut-chart-wrapper">
            <svg viewBox="0 0 160 160" class="doughnut-svg" aria-hidden="true">
              <!-- Background / segments using dasharrays on circular path -->
              <!-- Purple: 45% (dasharray 158 351, offset 0) -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#6366f1" stroke-width="24"
                stroke-dasharray="158 351"
                stroke-dashoffset="0"
              />
              <!-- Coral: 25% (dasharray 88 351, offset -158) -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#f43f5e" stroke-width="24"
                stroke-dasharray="88 351"
                stroke-dashoffset="-158"
              />
              <!-- Cyan/Blue: 30% (dasharray 105 351, offset -246) -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#0ea5e9" stroke-width="24"
                stroke-dasharray="105 351"
                stroke-dashoffset="-246"
              />
              <!-- Center Text -->
              <text x="80" y="76" text-anchor="middle" class="doughnut-center-lbl">Total Checks</text>
              <text x="80" y="94" text-anchor="middle" class="doughnut-center-val">18,425</text>
            </svg>
          </div>
        </div>

        <!-- Lower Card 3: Revenue by Category / Role Distribution Doughnut -->
        <div class="card category-doughnut-card">
          <div class="card-header-row">
            <div class="header-icon-group">
              <span class="icon-circle icon-circle-gold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2">
                  <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                  <path d="M4 6v12a2 2 0 0 0 2 2h14v-4"></path>
                  <circle cx="18" cy="12" r="2"></circle>
                </svg>
              </span>
              <div>
                <h3 class="card-title">Role Distribution</h3>
                <span class="card-subtitle">Permission tier allocation</span>
              </div>
            </div>
            <span class="dots-menu">⋮</span>
          </div>

          <div class="doughnut-chart-wrapper">
            <svg viewBox="0 0 160 160" class="doughnut-svg" aria-hidden="true">
              <!-- Multi-segment donut showing roles -->
              <!-- Purple segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#8b5cf6" stroke-width="24"
                stroke-dasharray="70 351" stroke-dashoffset="0"
              />
              <!-- Cyan segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#06b6d4" stroke-width="24"
                stroke-dasharray="60 351" stroke-dashoffset="-70"
              />
              <!-- Green segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#10b981" stroke-width="24"
                stroke-dasharray="60 351" stroke-dashoffset="-130"
              />
              <!-- Amber segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#f59e0b" stroke-width="24"
                stroke-dasharray="50 351" stroke-dashoffset="-190"
              />
              <!-- Coral segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#ef4444" stroke-width="24"
                stroke-dasharray="55 351" stroke-dashoffset="-240"
              />
              <!-- Magenta segment -->
              <circle
                cx="80" cy="80" r="56"
                fill="none" stroke="#ec4899" stroke-width="24"
                stroke-dasharray="56 351" stroke-dashoffset="-295"
              />
            </svg>
          </div>
        </div>
      </div>

      <!-- Quick Directory / Access Isolation Strip -->
      <div class="dashboard-footer-section">
        <div *hasPermission="'employees:view'; else noDashboardEmployees">
          <div class="quick-directory-banner">
            <div class="banner-left">
              <span class="banner-badge">👥 Employee Management</span>
              <span>Enterprise staff directory is online. Manage employees and records via the dedicated portal.</span>
            </div>
            <a routerLink="/employees" class="btn btn-primary btn-sm btn-portal">Open Employee Portal &rarr;</a>
          </div>
        </div>
        <ng-template #noDashboardEmployees>
          <div class="card card-restricted" role="alert">
            <div class="restricted-icon">🔒</div>
            <h3>Employee Directory Restricted</h3>
            <p>
              You are currently viewing this application without the <code>employees:view</code> permission.
              Guest users cannot view enterprise employee records.
            </p>
          </div>
        </ng-template>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Common Card Styling matching reference screenshot */
    .card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.7);
      border-radius: 18px;
      padding: 1.25rem 1.4rem;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.02);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .card-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }

    .card-subtitle {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .dots-menu {
      color: #94a3b8;
      cursor: pointer;
      font-size: 1.1rem;
      padding: 0 0.25rem;
    }

    .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1rem;
    }

    .header-icon-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .icon-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .icon-circle-blue { background: #eff6ff; }
    .icon-circle-pink { background: #fff1f2; }
    .icon-circle-green { background: #ecfdf5; }
    .icon-circle-cyan { background: #f0f9ff; }
    .icon-circle-gold { background: #fefce8; }

    .pill-dropdown {
      font-size: 0.75rem;
      font-weight: 600;
      color: #475569;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9999px;
      padding: 0.25rem 0.65rem;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      cursor: pointer;
    }

    /* Upper Grid: 3-Column Asymmetric */
    .upper-grid {
      display: grid;
      grid-template-columns: 2.2fr 1.8fr 1.6fr;
      gap: 1.25rem;
    }

    @media (max-width: 1200px) {
      .upper-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (max-width: 768px) {
      .upper-grid {
        grid-template-columns: 1fr;
      }
    }

    /* 2x2 Metric Cards */
    .metric-cards-2x2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .metric-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 1.1rem 1.25rem;
    }

    .card-header-mini {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .metric-title {
      font-size: 0.825rem;
      font-weight: 600;
      color: #475569;
    }

    .live-signal-badge {
      font-size: 0.68rem;
      font-weight: 700;
      color: #059669;
      background: #ecfdf5;
      padding: 0.15rem 0.5rem;
      border-radius: 9999px;
    }

    .metric-body-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 0.6rem;
    }

    .metric-text-group {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .metric-number {
      font-size: 1.45rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .metric-trend {
      font-size: 0.75rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
    }
    .trend-up { color: #059669; }
    .trend-amber { color: #d97706; }
    .trend-down { color: #e11d48; }

    /* Mini Charts */
    .mini-chart {
      width: 65px;
      height: 35px;
      display: flex;
      align-items: flex-end;
      justify-content: flex-end;
    }

    .mini-bars {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      height: 28px;
    }
    .bar {
      width: 6px;
      background: #bfdbfe;
      border-radius: 3px;
    }
    .bar-1 { height: 10px; }
    .bar-2 { height: 16px; }
    .bar-3 { height: 20px; }
    .bar-4 { height: 28px; }
    .bar-5 { height: 12px; }
    .bar-active { background: #3b82f6; }

    .mini-bars-purple {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      height: 28px;
    }
    .bar-p {
      width: 5px;
      background: #e9d5ff;
      border-radius: 3px;
    }
    .bar-p-1 { height: 12px; }
    .bar-p-2 { height: 22px; }
    .bar-p-3 { height: 16px; }
    .bar-p-4 { height: 28px; }
    .bar-p-5 { height: 20px; }
    .bar-p-6 { height: 25px; }
    .bar-p-active { background: #8b5cf6; }

    .mini-wave {
      width: 70px;
      height: 30px;
    }
    .wave-svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .mini-ring {
      width: 38px;
      height: 38px;
    }
    .circular-chart {
      display: block;
      max-width: 100%;
      max-height: 100%;
    }
    .circle-bg {
      fill: none;
      stroke: #e2e8f0;
      stroke-width: 3.8;
    }
    .circle {
      fill: none;
      stroke: #3b82f6;
      stroke-width: 3.8;
      stroke-linecap: round;
    }
    .percentage {
      fill: #3b82f6;
      font-size: 0.5rem;
      font-weight: 700;
      text-anchor: middle;
    }

    /* Status Card */
    .status-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .stacked-bar-container {
      margin: 1rem 0;
    }

    .stacked-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 0.35rem;
      padding: 0 0.2rem;
    }

    .stacked-bar {
      height: 8px;
      background: #f1f5f9;
      border-radius: 9999px;
      overflow: hidden;
      display: flex;
    }
    .seg-blue { background: #3b82f6; }
    .seg-green { background: #10b981; }
    .seg-yellow { background: #f59e0b; }
    .seg-red { background: #ef4444; }

    .status-items-list {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }

    .status-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.825rem;
    }

    .dot-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: #475569;
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .dot-blue { background: #3b82f6; }
    .dot-green { background: #10b981; }
    .dot-yellow { background: #f59e0b; }
    .dot-red { background: #ef4444; }

    .status-val {
      color: #0f172a;
      font-weight: 700;
    }

    /* Health Card */
    .health-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
    }

    .health-center-stat {
      text-align: center;
      margin: 1.25rem 0 0.5rem;
    }

    .health-percentage {
      font-size: 2.2rem;
      font-weight: 800;
      color: #0f172a;
      display: block;
      letter-spacing: -0.02em;
    }

    .health-trend {
      font-size: 0.775rem;
      color: #059669;
      font-weight: 600;
      margin-top: 0.2rem;
      display: block;
    }

    .health-wave-container {
      margin-top: auto;
      height: 75px;
      width: 100%;
    }

    .area-wave-svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    /* Lower Grid */
    .lower-grid {
      display: grid;
      grid-template-columns: 2.8fr 1.6fr 1.6fr;
      gap: 1.25rem;
    }

    @media (max-width: 1200px) {
      .lower-grid {
        grid-template-columns: 1fr;
      }
    }

    /* Overview Chart Card */
    .overview-chart-body {
      display: flex;
      gap: 1.5rem;
      margin-top: 1rem;
      align-items: center;
    }

    .overview-stat-boxes {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-width: 110px;
    }

    .stat-pill-box {
      border-radius: 12px;
      padding: 0.85rem 1rem;
      display: flex;
      flex-direction: column;
    }
    .box-blue {
      background: #eff6ff;
    }
    .box-yellow {
      background: #fefce8;
    }

    .stat-box-val {
      font-size: 1.25rem;
      font-weight: 800;
      color: #0f172a;
    }

    .stat-box-lbl {
      font-size: 0.72rem;
      color: #64748b;
      margin-top: 0.15rem;
    }

    .multi-line-chart-area {
      flex: 1;
      display: flex;
      gap: 0.5rem;
      height: 120px;
      align-items: center;
    }

    .y-axis-labels {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
      font-size: 0.65rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .lines-svg {
      flex: 1;
      height: 100%;
      overflow: visible;
    }

    /* Doughnut Cards */
    .doughnut-chart-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem 0;
    }

    .doughnut-svg {
      width: 155px;
      height: 155px;
      transform: rotate(-90deg);
    }

    .doughnut-center-lbl {
      transform: rotate(90deg);
      transform-origin: 80px 80px;
      font-size: 0.65rem;
      fill: #64748b;
      font-weight: 600;
    }

    .doughnut-center-val {
      transform: rotate(90deg);
      transform-origin: 80px 80px;
      font-size: 1.05rem;
      fill: #0f172a;
      font-weight: 800;
    }

    /* Quick Directory Banner */
    .quick-directory-banner {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.7);
      border-radius: 14px;
      padding: 1rem 1.4rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.85rem;
      color: #334155;
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .banner-badge {
      font-weight: 700;
      color: #0f172a;
    }

    .btn-portal {
      font-weight: 600;
      text-decoration: none;
    }

    .card-restricted {
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 16px;
      padding: 1.5rem;
      text-align: center;
      color: #991b1b;
    }
    .restricted-icon {
      font-size: 1.75rem;
      margin-bottom: 0.5rem;
    }
    .card-restricted h3 {
      margin: 0 0 0.5rem;
      font-size: 1.15rem;
      color: #991b1b;
    }
    .card-restricted p {
      margin: 0;
      font-size: 0.875rem;
      color: #b91c1c;
    }
  `],
})
export class DashboardScreen {
  protected readonly accessLens = inject(AccessLensService);

  protected readonly heldCount = computed(() => {
    return this.accessLens.snapshot().size;
  });
}

