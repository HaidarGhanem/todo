import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Task Priority and Status Components
export const PriorityBadge = ({ priority }) => {
  const styles = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
    high: 'bg-red-100 text-red-800 border-red-200',
    critical: 'bg-purple-100 text-purple-800 border-purple-200'
  };
  
  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${styles[priority] || styles.medium}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const styles = {
    todo: 'bg-gray-100 text-gray-800 border-gray-200',
    in_progress: 'bg-blue-100 text-blue-800 border-blue-200',
    completed: 'bg-green-100 text-green-800 border-green-200'
  };
  
  const labels = {
    todo: 'Awaiting Orders',
    in_progress: 'In Battle', 
    completed: 'Victory!'
  };
  
  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${styles[status] || styles.todo}`}>
      {labels[status] || status}
    </span>
  );
};

export const CategoryBadge = ({ category }) => {
  const styles = {
    battle: 'bg-red-50 text-red-700 border-red-200',
    strategy: 'bg-blue-50 text-blue-700 border-blue-200',
    reconnaissance: 'bg-green-50 text-green-700 border-green-200',
    logistics: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    diplomacy: 'bg-purple-50 text-purple-700 border-purple-200'
  };
  
  const icons = {
    battle: '⚔️',
    strategy: '🧠',
    reconnaissance: '🔍',
    logistics: '📦',
    diplomacy: '🤝'
  };
  
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${styles[category] || styles.battle}`}>
      <span>{icons[category] || '⚔️'}</span>
      {category.charAt(0).toUpperCase() + category.slice(1)}
    </span>
  );
};

// Stats Components
export const StatsCard = ({ title, value, subtitle, type = "default", icon }) => {
  const gradients = {
    total: 'bg-gradient-to-br from-blue-500 to-blue-600',
    completed: 'bg-gradient-to-br from-green-500 to-green-600', 
    pending: 'bg-gradient-to-br from-yellow-500 to-yellow-600',
    skill: 'bg-gradient-to-br from-purple-500 to-indigo-600',
    default: 'bg-gradient-to-br from-gray-500 to-gray-600'
  };
  
  return (
    <div className={`stats-card stats-card-${type} ${gradients[type]} text-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/80 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-white/70 text-sm mt-1">{subtitle}</p>}
        </div>
        {icon && (
          <div className="text-4xl opacity-80">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export const SkillBar = ({ skill, level, maxLevel = 100 }) => {
  const percentage = (level / maxLevel) * 100;
  
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700">{skill}</span>
        <span className="text-sm text-gray-500">{level}/{maxLevel}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2 rounded-full transition-all duration-500"
          style={{ width: `${Math.min(percentage, 100)}%` }}
        ></div>
      </div>
    </div>
  );
};

// Navigation Components
export const NavItem = ({ active, children, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`nav-item px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
        active 
          ? 'nav-item-active bg-purple-500 text-white shadow-lg' 
          : 'nav-item-inactive text-gray-600 hover:bg-purple-50 hover:text-purple-600'
      }`}
    >
      {children}
    </button>
  );
};

// Task Components
export const TaskCard = ({ task, onUpdate, onDelete, showProject = true }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    status: task.status,
    category: task.category,
    estimated_difficulty: task.estimated_difficulty,
    actual_time_spent: task.actual_time_spent || 0
  });

  const handleUpdate = async () => {
    try {
      await onUpdate(task.id, formData);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const getDifficultyStars = (difficulty) => {
    return '⭐'.repeat(Math.min(difficulty, 5)) + (difficulty > 5 ? `+${difficulty-5}` : '');
  };

  if (isEditing) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg border-2 border-purple-200">
        <div className="space-y-4">
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Mission Title"
          />
          
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 h-20"
            placeholder="Mission Description"
          />
          
          <div className="grid grid-cols-2 gap-4">
            <select
              value={formData.priority}
              onChange={(e) => setFormData({...formData, priority: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical Priority</option>
            </select>
            
            <select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="battle">Battle</option>
              <option value="strategy">Strategy</option>
              <option value="reconnaissance">Reconnaissance</option>
              <option value="logistics">Logistics</option>
              <option value="diplomacy">Diplomacy</option>
            </select>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <select
              value={formData.status}
              onChange={(e) => setFormData({...formData, status: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="todo">Awaiting Orders</option>
              <option value="in_progress">In Battle</option>
              <option value="completed">Victory!</option>
            </select>
            
            <input
              type="number"
              min="1"
              max="10"
              value={formData.estimated_difficulty}
              onChange={(e) => setFormData({...formData, estimated_difficulty: parseInt(e.target.value)})}
              className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Difficulty (1-10)"
            />
            
            <input
              type="number"
              min="0"
              value={formData.actual_time_spent}
              onChange={(e) => setFormData({...formData, actual_time_spent: parseInt(e.target.value)})}
              className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Time (minutes)"
            />
          </div>
          
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              className="px-6 py-2 bg-purple-500 text-white rounded-xl hover:bg-purple-600 transition-colors"
            >
              Save Mission
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-gray-900 mb-2">{task.title}</h3>
          {task.description && (
            <p className="text-gray-600 text-sm mb-3">{task.description}</p>
          )}
        </div>
        
        <div className="flex gap-2 ml-4">
          <button
            onClick={() => setIsEditing(true)}
            className="text-gray-400 hover:text-purple-500 transition-colors"
            title="Edit Mission"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="text-gray-400 hover:text-red-500 transition-colors"
            title="Abandon Mission"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
        <CategoryBadge category={task.category} />
      </div>
      
      <div className="flex justify-between items-center text-sm text-gray-500">
        <div className="flex items-center gap-4">
          <span>Difficulty: {getDifficultyStars(task.estimated_difficulty)}</span>
          <span>Reward: {task.skill_points} SP</span>
        </div>
        
        <div className="text-right">
          {task.completed_at && (
            <span className="text-green-600">Conquered {new Date(task.completed_at).toLocaleDateString()}</span>
          )}
          {!task.completed_at && task.due_date && (
            <span className="text-orange-600">Due {new Date(task.due_date).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    </div>
  );
};

// Territory Map Component
export const TerritoryMap = ({ territories = [], userStats = {} }) => {
  const getTerritoryIcon = (type) => {
    const icons = {
      village: '🏘️',
      town: '🏘️',
      city: '🏙️',
      fortress: '🏰',
      capital: '👑'
    };
    return icons[type] || '🏘️';
  };
  
  const canConquer = (territory) => {
    return userStats.total_skill_points >= territory.required_skill_points && !territory.is_conquered;
  };
  
  return (
    <div className="bg-gradient-to-b from-green-100 to-blue-100 rounded-2xl p-8 shadow-inner min-h-96 relative overflow-hidden">
      {/* Background map image */}
      <div 
        className="absolute inset-0 opacity-20 bg-cover bg-center"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1717343822902-6ac9b9d661d1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxiYXR0bGUlMjBtYXB8ZW58MHx8fHwxNzU0OTI1ODI3fDA&ixlib=rb-4.1.0&q=85)'
        }}
      />
      
      <div className="relative z-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Conquest Map</h2>
        
        <div className="relative w-full h-80">
          {territories.map((territory) => (
            <div
              key={territory.id}
              className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300 ${
                territory.is_conquered 
                  ? 'text-green-600 scale-110' 
                  : canConquer(territory)
                  ? 'text-orange-500 hover:scale-125 animate-pulse'
                  : 'text-gray-400'
              }`}
              style={{
                left: `${territory.position_x * 100}%`,
                top: `${territory.position_y * 100}%`
              }}
              title={`${territory.name} - ${territory.description} (${territory.required_skill_points} SP required)`}
            >
              <div className="text-center">
                <div className="text-3xl mb-1">{getTerritoryIcon(territory.type)}</div>
                <div className="text-xs font-medium px-2 py-1 bg-white/80 rounded-full shadow">
                  {territory.name}
                </div>
                {territory.is_conquered && (
                  <div className="text-xs text-green-600 font-bold mt-1">CONQUERED</div>
                )}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 flex justify-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 shadow-lg">
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 bg-gray-400 rounded-full"></span>
                Locked
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></span>
                Available
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 bg-green-600 rounded-full"></span>
                Conquered
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Project Components
export const ProjectCard = ({ project, onSelect, onDelete }) => {
  const completionRate = project.total_tasks > 0 ? (project.completed_tasks / project.total_tasks) * 100 : 0;
  
  return (
    <div 
      className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      onClick={() => onSelect(project)}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div 
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: project.color }}
            ></div>
            <h3 className="text-lg font-bold text-gray-900">{project.name}</h3>
          </div>
          {project.description && (
            <p className="text-gray-600 text-sm">{project.description}</p>
          )}
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(project.id);
          }}
          className="text-gray-400 hover:text-red-500 transition-colors p-1"
          title="Delete Campaign"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Progress</span>
          <span className="font-medium">{project.completed_tasks} / {project.total_tasks} missions</span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="h-2 rounded-full transition-all duration-500"
            style={{ 
              width: `${completionRate}%`,
              backgroundColor: project.color 
            }}
          ></div>
        </div>
        
        <div className="text-xs text-gray-500">
          Created {new Date(project.created_at).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
};

// Loading Components
export const LoadingSpinner = () => (
  <div className="flex justify-center items-center p-8">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
  </div>
);

// Modal Components
export const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};