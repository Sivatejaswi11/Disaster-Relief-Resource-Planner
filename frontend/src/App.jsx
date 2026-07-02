import React, { useState } from 'react';
import './App.css';

// Components
import CO1_AgentFormulation from './components/CO1_AgentFormulation';
import CO2_SearchAlgorithms from './components/CO2_SearchAlgorithms';
import CO3_CSPResourcePlanning from './components/CO3_CSPResourcePlanning';
import CO4_MultiAgentAdversarial from './components/CO4_MultiAgentAdversarial';
import CO5_UncertaintyDecisions from './components/CO5_UncertaintyDecisions';

export default function App() {
  const [activeTab, setActiveTab] = useState('CO2');

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'CO1':
        return <CO1_AgentFormulation />;
      case 'CO2':
        return <CO2_SearchAlgorithms />;
      case 'CO3':
        return <CO3_CSPResourcePlanning />;
      case 'CO4':
        return <CO4_MultiAgentAdversarial />;
      case 'CO5':
        return <CO5_UncertaintyDecisions />;
      default:
        return <CO2_SearchAlgorithms />;
    }
  };

  return (
    <div className="app-shell">
      {/* Dynamic Header / Navigation Tabs */}
      <header className="app-header">
        <div className="logo-section">
          <h1>Disaster Relief Planner</h1>
          <span>AI Search & CSP Solver</span>
        </div>
        
        <nav className="co-tabs-nav">
          <button 
            className={`tab-btn ${activeTab === 'CO1' ? 'active' : ''}`}
            onClick={() => setActiveTab('CO1')}
          >
            CO1: PEAS & Formulation
          </button>
          <button 
            className={`tab-btn ${activeTab === 'CO2' ? 'active' : ''}`}
            onClick={() => setActiveTab('CO2')}
          >
            CO2: Search Profiler
          </button>
          <button 
            className={`tab-btn ${activeTab === 'CO3' ? 'active' : ''}`}
            onClick={() => setActiveTab('CO3')}
          >
            CO3: CSP Scheduling
          </button>
          <button 
            className={`tab-btn ${activeTab === 'CO4' ? 'active' : ''}`}
            onClick={() => setActiveTab('CO4')}
          >
            CO4: Adversarial MAX/MIN
          </button>
          <button 
            className={`tab-btn ${activeTab === 'CO5' ? 'active' : ''}`}
            onClick={() => setActiveTab('CO5')}
          >
            CO5: Uncertainty & Bayes
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="app-main">
        {renderActiveTab()}
      </main>
    </div>
  );
}
