import React, { useState, useEffect } from 'react';
import './BattleSystem.css';

// Battle System Component for Interactive Task Battles
export const BattleModal = ({ isOpen, onClose, task, onBattleResult }) => {
  const [battlePhase, setBattlePhase] = useState('preparation'); // preparation, battle, result
  const [battleProgress, setBattleProgress] = useState(0);
  const [playerHealth, setPlayerHealth] = useState(100);
  const [enemyHealth, setEnemyHealth] = useState(100);
  const [battleLog, setBattleLog] = useState([]);
  const [battleResult, setBattleResult] = useState(null);
  const [showActions, setShowActions] = useState(false);

  const battleMessages = {
    battle: [
      "⚔️ Steel clashes against steel!",
      "🏹 Arrows fly through the air!", 
      "🛡️ You raise your shield!",
      "💥 A powerful strike lands!",
      "⚡ Lightning reflexes save the day!",
      "🔥 Battle fury consumes you!",
      "🎯 Perfect tactical positioning!",
      "💪 Your strength overwhelms the enemy!"
    ],
    reconnaissance: [
      "👁️ Studying enemy movements...",
      "🔍 Gathering intelligence...",
      "🕵️ Moving through shadows...",
      "📋 Documenting findings...",
      "🗺️ Mapping the terrain...",
      "📡 Intercepting communications...",
      "🎭 Maintaining cover identity...",
      "💡 Uncovering hidden secrets!"
    ],
    strategy: [
      "🧠 Analyzing battlefield conditions...",
      "📊 Calculating odds of success...",
      "🎯 Positioning troops strategically...",
      "⚖️ Weighing tactical options...",
      "🔮 Anticipating enemy moves...",
      "📈 Optimizing resource allocation...",
      "🎪 Executing complex maneuvers...",
      "🏆 Strategic brilliance pays off!"
    ],
    logistics: [
      "📦 Securing supply lines...",
      "🚛 Coordinating transportation...",
      "⚙️ Managing equipment...",
      "📋 Organizing inventory...",
      "🔧 Maintaining battle readiness...",
      "📊 Optimizing distribution...",
      "🎯 Ensuring operational efficiency...",
      "✅ Mission supplies secured!"
    ],
    diplomacy: [
      "🤝 Negotiating terms...",
      "👑 Meeting with dignitaries...",
      "📜 Drafting agreements...",
      "🎭 Reading between the lines...",
      "💬 Finding common ground...",
      "⚖️ Balancing competing interests...",
      "🕊️ Building bridges...",
      "🏛️ Diplomatic victory achieved!"
    ]
  };

  const getEnemyType = (category, difficulty) => {
    const enemies = {
      battle: ['Orc Warrior', 'Rival Knight', 'Dragon', 'Bandit Leader', 'Dark Sorcerer'],
      reconnaissance: ['Shadow Agent', 'Enemy Scout', 'Spy Network', 'Hidden Fortress', 'Secret Document'],
      strategy: ['Enemy General', 'Siege Engine', 'Tactical Puzzle', 'War Council', 'Battle Formation'],
      logistics: ['Supply Chain', 'Transport Crisis', 'Resource Shortage', 'Equipment Failure', 'Time Constraint'],
      diplomacy: ['Hostile Ambassador', 'Trade Dispute', 'Alliance Crisis', 'Peace Treaty', 'Royal Court']
    };
    
    const categoryEnemies = enemies[category] || enemies.battle;
    return categoryEnemies[Math.min(difficulty - 1, categoryEnemies.length - 1)];
  };

  const getDifficultyColor = (difficulty) => {
    if (difficulty <= 3) return 'text-green-600';
    if (difficulty <= 6) return 'text-yellow-600';
    if (difficulty <= 8) return 'text-red-600';
    return 'text-purple-600';
  };

  const addBattleLog = (message) => {
    setBattleLog(prev => [...prev.slice(-4), message]);
  };

  const startBattle = () => {
    setBattlePhase('battle');
    setShowActions(true);
    addBattleLog(`⚔️ Battle begins against ${getEnemyType(task.category, task.estimated_difficulty)}!`);
    
    // Auto-progress the battle with dramatic timing
    const battleTimer = setInterval(() => {
      setBattleProgress(prev => {
        if (prev >= 100) {
          clearInterval(battleTimer);
          endBattle();
          return 100;
        }
        
        // Add random battle events
        if (prev % 20 === 0) {
          const messages = battleMessages[task.category] || battleMessages.battle;
          const randomMessage = messages[Math.floor(Math.random() * messages.length)];
          addBattleLog(randomMessage);
        }
        
        // Simulate health changes for drama
        if (Math.random() < 0.3) {
          setPlayerHealth(h => Math.max(20, h - Math.random() * 10));
          setEnemyHealth(h => Math.max(0, h - Math.random() * 15));
        }
        
        return prev + 2;
      });
    }, 100);
  };

  const endBattle = () => {
    setBattlePhase('result');
    setShowActions(false);
    
    // Battle outcome is random but influenced by difficulty
    const difficultyFactor = (11 - task.estimated_difficulty) / 10; // Higher difficulty = lower success chance
    const isVictory = Math.random() < (0.7 + difficultyFactor * 0.2); // 70-90% base success rate
    
    setBattleResult(isVictory);
    
    if (isVictory) {
      addBattleLog("🏆 VICTORY! The enemy has been defeated!");
      addBattleLog(`🎖️ You earned ${task.skill_points} Skill Points!`);
      setPlayerHealth(Math.max(50, playerHealth));
      setEnemyHealth(0);
    } else {
      addBattleLog("💀 DEFEAT! The enemy proved too strong...");
      addBattleLog("🔄 But you gained valuable experience!");
      setPlayerHealth(10);
      setEnemyHealth(Math.max(30, enemyHealth));
    }
  };

  const handleBattleComplete = (completed) => {
    const finalResult = {
      victory: battleResult,
      completed: completed,
      skillPoints: completed && battleResult ? task.skill_points : Math.floor(task.skill_points * 0.3),
      experienceGained: completed ? task.estimated_difficulty * 10 : task.estimated_difficulty * 3
    };
    
    onBattleResult(finalResult);
    onClose();
  };

  const resetBattle = () => {
    setBattlePhase('preparation');
    setBattleProgress(0);
    setPlayerHealth(100);
    setEnemyHealth(100);
    setBattleLog([]);
    setBattleResult(null);
    setShowActions(false);
  };

  useEffect(() => {
    if (isOpen) {
      resetBattle();
    }
  }, [isOpen, task]);

  if (!isOpen) return null;

  return (
    <div className="battle-modal-backdrop">
      <div className="battle-modal">
        <div className="battle-header">
          <h2 className="text-2xl font-bold text-white mb-2">
            ⚔️ {battlePhase === 'preparation' ? 'Prepare for Battle' : 
                 battlePhase === 'battle' ? 'Battle in Progress' : 'Battle Complete'}
          </h2>
          <div className="battle-mission-info">
            <h3 className="text-lg font-semibold text-yellow-300">{task.title}</h3>
            <div className="flex gap-4 text-sm text-gray-300 mt-1">
              <span>Category: <span className="text-white">{task.category}</span></span>
              <span>Difficulty: <span className={`font-bold ${getDifficultyColor(task.estimated_difficulty)}`}>
                {'⭐'.repeat(task.estimated_difficulty)}
              </span></span>
              <span>Reward: <span className="text-purple-300">{task.skill_points} SP</span></span>
            </div>
          </div>
        </div>

        {battlePhase === 'preparation' && (
          <div className="battle-preparation">
            <div 
              className="battle-background"
              style={{
                backgroundImage: 'url(https://images.unsplash.com/photo-1580136579312-94651dfd596d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxiYXR0bGV8ZW58MHx8fHwxNzU0OTI3NDE2fDA&ixlib=rb-4.1.0&q=85)'
              }}
            />
            <div className="preparation-content">
              <div className="enemy-info">
                <h3 className="text-xl font-bold text-red-400 mb-2">
                  Enemy: {getEnemyType(task.category, task.estimated_difficulty)}
                </h3>
                <p className="text-gray-300 mb-4">
                  A formidable opponent awaits. Your {task.category} skills will be tested!
                </p>
                <div className="text-sm text-gray-400">
                  <p>• Victory grants full skill points and territory progress</p>
                  <p>• Defeat still provides learning experience</p>
                  <p>• Your final result depends on actual task completion</p>
                </div>
              </div>
              
              <div className="flex gap-4 mt-6">
                <button
                  onClick={startBattle}
                  className="battle-button battle-button-primary"
                >
                  ⚔️ Begin Battle!
                </button>
                <button
                  onClick={onClose}
                  className="battle-button battle-button-secondary"
                >
                  🏃 Retreat
                </button>
              </div>
            </div>
          </div>
        )}

        {battlePhase === 'battle' && (
          <div className="battle-in-progress">
            <div className="battle-arena">
              <div 
                className="battle-background battle-active"
                style={{
                  backgroundImage: 'url(https://images.unsplash.com/photo-1578320781060-fdd7b66f1534?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwzfHxiYXR0bGV8ZW58MHx8fHwxNzU0OTI3NDE2fDA&ixlib=rb-4.1.0&q=85)'
                }}
              />
              
              <div className="health-bars">
                <div className="health-bar">
                  <div className="health-label">👤 You</div>
                  <div className="health-bar-container">
                    <div 
                      className="health-bar-fill health-player"
                      style={{ width: `${playerHealth}%` }}
                    />
                  </div>
                  <span className="health-text">{Math.round(playerHealth)}/100</span>
                </div>
                
                <div className="health-bar">
                  <div className="health-label">👹 Enemy</div>
                  <div className="health-bar-container">
                    <div 
                      className="health-bar-fill health-enemy"
                      style={{ width: `${enemyHealth}%` }}
                    />
                  </div>
                  <span className="health-text">{Math.round(enemyHealth)}/100</span>
                </div>
              </div>

              <div className="battle-progress">
                <div className="battle-progress-bar">
                  <div 
                    className="battle-progress-fill"
                    style={{ width: `${battleProgress}%` }}
                  />
                </div>
                <div className="text-center text-white font-semibold mt-2">
                  Battle Progress: {Math.round(battleProgress)}%
                </div>
              </div>
            </div>

            <div className="battle-log">
              {battleLog.map((message, index) => (
                <div key={index} className="battle-log-entry">
                  {message}
                </div>
              ))}
            </div>
          </div>
        )}

        {battlePhase === 'result' && (
          <div className="battle-result">
            <div 
              className="battle-background"
              style={{
                backgroundImage: battleResult 
                  ? 'url(https://images.unsplash.com/photo-1508558936510-0af1e3cccbab?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHx2aWN0b3J5fGVufDB8fHx8MTc1NDkyNzQyMnww&ixlib=rb-4.1.0&q=85)'
                  : 'url(https://images.unsplash.com/photo-1580136579312-94651dfd596d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxiYXR0bGV8ZW58MHx8fHwxNzU0OTI3NDE2fDA&ixlib=rb-4.1.0&q=85)'
              }}
            />
            
            <div className="result-content">
              <div className={`result-indicator ${battleResult ? 'victory' : 'defeat'}`}>
                <div className="result-icon">
                  {battleResult ? '🏆' : '⚔️'}
                </div>
                <h3 className="result-title">
                  {battleResult ? 'GLORIOUS VICTORY!' : 'VALIANT EFFORT!'}
                </h3>
                <p className="result-subtitle">
                  {battleResult 
                    ? 'Your tactical prowess has triumphed!' 
                    : 'Experience gained through struggle!'
                  }
                </p>
              </div>

              <div className="result-questions">
                <h4 className="text-lg font-semibold text-white mb-4">
                  Now, Commander... Did you complete your mission in real life?
                </h4>
                
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => handleBattleComplete(true)}
                    className="battle-button battle-button-success"
                  >
                    ✅ Mission Accomplished!
                  </button>
                  <button
                    onClick={() => handleBattleComplete(false)}
                    className="battle-button battle-button-failure"
                  >
                    ❌ Mission Failed...
                  </button>
                </div>
                
                <div className="text-center text-sm text-gray-300 mt-4">
                  <p>• Honest reporting affects your true skill progression</p>
                  <p>• Failed missions still provide learning experience</p>
                </div>
              </div>
            </div>

            <div className="battle-log final-log">
              {battleLog.slice(-3).map((message, index) => (
                <div key={index} className="battle-log-entry">
                  {message}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Battle Notification Component
export const BattleNotification = ({ show, result, onClose }) => {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  if (!show) return null;

  return (
    <div className="battle-notification">
      <div className={`notification-content ${result.victory && result.completed ? 'success' : 'partial'}`}>
        <div className="notification-icon">
          {result.victory && result.completed ? '🏆' : result.completed ? '⭐' : '📚'}
        </div>
        <div className="notification-text">
          <div className="notification-title">
            {result.victory && result.completed ? 'TOTAL VICTORY!' :
             result.completed ? 'MISSION ACCOMPLISHED!' : 
             'EXPERIENCE GAINED'}
          </div>
          <div className="notification-subtitle">
            +{result.skillPoints} Skill Points | +{result.experienceGained} XP
          </div>
        </div>
        <button onClick={onClose} className="notification-close">×</button>
      </div>
    </div>
  );
};

export default { BattleModal, BattleNotification };