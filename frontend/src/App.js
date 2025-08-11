import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import {
  StatsCard,
  SkillBar,
  NavItem,
  TaskCard,
  TerritoryMap,
  ProjectCard,
  LoadingSpinner,
  Modal,
  PriorityBadge,
  StatusBadge,
  CategoryBadge
} from './Components';
import { BattleModal, BattleNotification } from './BattleSystem';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Main Dashboard Component
const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [territories, setTerritories] = useState([]);
  const [userStats, setUserStats] = useState({});
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  
  // Modal states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  
  // Battle system states
  const [isBattleModalOpen, setIsBattleModalOpen] = useState(false);
  const [battleTask, setBattleTask] = useState(null);
  const [battleNotification, setBattleNotification] = useState({ show: false, result: null });

  // Load initial data
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [tasksRes, projectsRes, statsRes, analyticsRes, territoriesRes] = await Promise.all([
        axios.get(`${API}/tasks`),
        axios.get(`${API}/projects`),
        axios.get(`${API}/stats`),
        axios.get(`${API}/analytics`),
        axios.get(`${API}/territories`)
      ]);

      setTasks(tasksRes.data);
      setProjects(projectsRes.data);
      setUserStats(statsRes.data);
      setAnalytics(analyticsRes.data);
      setTerritories(territoriesRes.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (taskData) => {
    try {
      const response = await axios.post(`${API}/tasks`, taskData);
      setTasks([response.data, ...tasks]);
      setIsTaskModalOpen(false);
      
      // Launch battle for new task
      setBattleTask(response.data);
      setIsBattleModalOpen(true);
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleBattleResult = async (result) => {
    try {
      // Update the task based on battle result
      const updateData = {
        status: result.completed ? 'completed' : 'in_progress',
        actual_time_spent: Math.floor(Math.random() * 120) + 30 // Random time for demo
      };
      
      await axios.put(`${API}/tasks/${battleTask.id}`, updateData);
      
      // Show notification
      setBattleNotification({ show: true, result });
      
      // Refresh dashboard data
      loadDashboardData();
      
      // Handle territory conquest if completed successfully
      if (result.completed && result.victory) {
        await handleTerritoryConquest(result.skillPoints);
      }
      
    } catch (error) {
      console.error('Error updating task after battle:', error);
    }
  };

  const handleTerritoryConquest = async (skillPoints) => {
    try {
      // Find an unconquered territory that can be unlocked
      const availableTerritory = territories.find(t => 
        !t.is_conquered && userStats.total_skill_points + skillPoints >= t.required_skill_points
      );
      
      if (availableTerritory) {
        await axios.post(`${API}/territories/${availableTerritory.id}/conquer`, {
          task_id: battleTask.id
        });
      }
    } catch (error) {
      console.error('Error conquering territory:', error);
    }
  };

  const updateTask = async (taskId, updateData) => {
    try {
      const response = await axios.put(`${API}/tasks/${taskId}`, updateData);
      setTasks(tasks.map(task => task.id === taskId ? response.data : task));
      loadDashboardData(); // Refresh stats
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await axios.delete(`${API}/tasks/${taskId}`);
      setTasks(tasks.filter(task => task.id !== taskId));
      loadDashboardData(); // Refresh stats
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const createProject = async (projectData) => {
    try {
      const response = await axios.post(`${API}/projects`, projectData);
      setProjects([response.data, ...projects]);
      setIsProjectModalOpen(false);
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const deleteProject = async (projectId) => {
    try {
      await axios.delete(`${API}/projects/${projectId}`);
      setProjects(projects.filter(project => project.id !== projectId));
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
      }
    } catch (error) {
      console.error('Error deleting project:', error);
    }
  };

  // Filter tasks based on selected project
  const filteredTasks = selectedProject 
    ? tasks.filter(task => task.project_id === selectedProject.id)
    : tasks.filter(task => !task.project_id);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">War Commander</h1>
                <p className="text-sm text-gray-600">Conquer your tasks, rule your productivity</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">Level {userStats.level}</p>
                <p className="text-lg font-bold text-purple-600">{userStats.total_skill_points} SP</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation */}
        <div className="flex flex-wrap gap-2 mb-8 p-1 bg-white rounded-2xl shadow-sm">
          <NavItem active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>
            🏛️ Command Center
          </NavItem>
          <NavItem active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')}>
            ⚔️ Missions
          </NavItem>
          <NavItem active={activeTab === 'projects'} onClick={() => setActiveTab('projects')}>
            🎯 Campaigns
          </NavItem>
          <NavItem active={activeTab === 'map'} onClick={() => setActiveTab('map')}>
            🗺️ Conquest Map
          </NavItem>
          <NavItem active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')}>
            📊 War Room
          </NavItem>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatsCard 
                title="Total Missions" 
                value={analytics.total_tasks || 0}
                subtitle={`${analytics.completion_rate ? Math.round(analytics.completion_rate * 100) : 0}% completed`}
                type="total"
                icon="⚔️"
              />
              <StatsCard 
                title="Victories" 
                value={analytics.completed_tasks || 0}
                subtitle="Missions conquered"
                type="completed"
                icon="🏆"
              />
              <StatsCard 
                title="Skill Points" 
                value={userStats.total_skill_points || 0}
                subtitle={`Level ${userStats.level || 1} Commander`}
                type="skill"
                icon="⭐"
              />
              <StatsCard 
                title="Territories" 
                value={userStats.territories_conquered || 0}
                subtitle={`${territories.length - (userStats.territories_conquered || 0)} remaining`}
                type="pending"
                icon="🏰"
              />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
                <div className="space-y-3">
                  <button 
                    onClick={() => setIsTaskModalOpen(true)}
                    className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white p-4 rounded-xl hover:from-purple-600 hover:to-indigo-700 transition-all duration-200 flex items-center justify-center gap-3"
                  >
                    <span className="text-xl">⚔️</span>
                    <span className="font-semibold">New Battle Mission</span>
                  </button>
                  <button 
                    onClick={() => setIsProjectModalOpen(true)}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 flex items-center justify-center gap-3"
                  >
                    <span className="text-xl">🎯</span>
                    <span className="font-semibold">New Campaign</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Combat Skills</h2>
                <div className="space-y-3">
                  <SkillBar skill="Battle Expertise" level={userStats.battle_expertise || 0} maxLevel={1000} />
                  <SkillBar skill="Strategy" level={userStats.strategy_expertise || 0} maxLevel={1000} />
                  <SkillBar skill="Reconnaissance" level={userStats.reconnaissance_expertise || 0} maxLevel={1000} />
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Missions</h2>
              <div className="space-y-4">
                {tasks.slice(0, 5).map(task => (
                  <div key={task.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-4">
                      <StatusBadge status={task.status} />
                      <div>
                        <h3 className="font-medium text-gray-900">{task.title}</h3>
                        <p className="text-sm text-gray-600">Difficulty: {'⭐'.repeat(task.estimated_difficulty)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-purple-600">{task.skill_points} SP</p>
                      <CategoryBadge category={task.category} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {selectedProject ? `${selectedProject.name} Missions` : 'Independent Missions'}
                </h2>
                <p className="text-gray-600">
                  {filteredTasks.length} mission{filteredTasks.length !== 1 ? 's' : ''} in your command
                </p>
              </div>
              <button 
                onClick={() => setIsTaskModalOpen(true)}
                className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-purple-600 hover:to-indigo-700 transition-all duration-200 flex items-center gap-2"
              >
                <span>⚔️</span>
                New Battle Mission
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredTasks.map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  onUpdate={updateTask}
                  onDelete={deleteTask}
                />
              ))}
            </div>

            {filteredTasks.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">⚔️</div>
                <h3 className="text-xl font-medium text-gray-900 mb-2">No missions assigned</h3>
                <p className="text-gray-600 mb-4">Ready to conquer new challenges?</p>
                <button 
                  onClick={() => setIsTaskModalOpen(true)}
                  className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-purple-600 hover:to-indigo-700 transition-all duration-200"
                >
                  Create Your First Battle Mission
                </button>
              </div>
            )}
          </div>
        )}

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Campaign Management</h2>
                <p className="text-gray-600">Organize your missions into strategic campaigns</p>
              </div>
              <button 
                onClick={() => setIsProjectModalOpen(true)}
                className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 flex items-center gap-2"
              >
                <span>🎯</span>
                New Campaign
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {projects.map(project => (
                <ProjectCard 
                  key={project.id}
                  project={project}
                  onSelect={(project) => {
                    setSelectedProject(project);
                    setActiveTab('tasks');
                  }}
                  onDelete={deleteProject}
                />
              ))}
            </div>

            {projects.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🎯</div>
                <h3 className="text-xl font-medium text-gray-900 mb-2">No campaigns active</h3>
                <p className="text-gray-600 mb-4">Start organizing your missions into strategic campaigns</p>
                <button 
                  onClick={() => setIsProjectModalOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                >
                  Create Your First Campaign
                </button>
              </div>
            )}
          </div>
        )}

        {/* Map Tab */}
        {activeTab === 'map' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Conquest Map</h2>
              <p className="text-gray-600">Complete missions to conquer new territories and expand your domain</p>
            </div>
            
            <TerritoryMap territories={territories} userStats={userStats} />
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <StatsCard 
                title="Territories Conquered" 
                value={userStats.territories_conquered || 0}
                subtitle={`${territories.length} total territories`}
                type="completed"
                icon="🏰"
              />
              <StatsCard 
                title="Total Skill Points" 
                value={userStats.total_skill_points || 0}
                subtitle="Unlock more territories"
                type="skill"
                icon="⭐"
              />
              <StatsCard 
                title="Commander Level" 
                value={userStats.level || 1}
                subtitle={`${userStats.experience_points || 0} XP`}
                type="total"
                icon="👑"
              />
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">War Room Analytics</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Mission Categories</h3>
                <div className="space-y-3">
                  {analytics.category_distribution?.map(item => (
                    <div key={item._id} className="flex justify-between items-center">
                      <CategoryBadge category={item._id} />
                      <span className="font-medium text-gray-900">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Priority Analysis</h3>
                <div className="space-y-3">
                  {analytics.priority_stats?.map(item => (
                    <div key={item.priority} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <PriorityBadge priority={item.priority} />
                        <span className="text-sm text-gray-600">
                          {Math.round(item.completion_rate * 100)}% completed
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2 rounded-full"
                          style={{ width: `${item.completion_rate * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <StatsCard 
                title="This Week" 
                value={analytics.recent_completed || 0}
                subtitle="Missions completed"
                type="completed"
                icon="📅"
              />
              <StatsCard 
                title="Success Rate" 
                value={`${Math.round((analytics.completion_rate || 0) * 100)}%`}
                subtitle="Overall performance"
                type="skill"
                icon="🎯"
              />
              <StatsCard 
                title="Current Streak" 
                value={userStats.current_streak || 0}
                subtitle={`Best: ${userStats.longest_streak || 0} days`}
                type="total"
                icon="🔥"
              />
              <StatsCard 
                title="Active Campaigns" 
                value={analytics.projects_count || 0}
                subtitle="Strategic operations"
                type="pending"
                icon="🎯"
              />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <TaskModal 
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={createTask}
        projects={projects}
        selectedProject={selectedProject}
      />

      <ProjectModal 
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSubmit={createProject}
      />

      {/* Battle System */}
      <BattleModal 
        isOpen={isBattleModalOpen}
        onClose={() => setIsBattleModalOpen(false)}
        task={battleTask}
        onBattleResult={handleBattleResult}
      />

      <BattleNotification 
        show={battleNotification.show}
        result={battleNotification.result}
        onClose={() => setBattleNotification({ show: false, result: null })}
      />
    </div>
  );
};

// Task Modal Component
const TaskModal = ({ isOpen, onClose, onSubmit, projects, selectedProject }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    category: 'battle',
    estimated_difficulty: 1,
    due_date: '',
    project_id: selectedProject?.id || ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = { ...formData };
    if (!submitData.project_id) delete submitData.project_id;
    if (!submitData.due_date) delete submitData.due_date;
    else submitData.due_date = new Date(submitData.due_date);
    
    onSubmit(submitData);
    setFormData({
      title: '',
      description: '',
      priority: 'medium',
      category: 'battle',
      estimated_difficulty: 1,
      due_date: '',
      project_id: selectedProject?.id || ''
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Battle Mission Assignment">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Battle Mission Title</label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Enter battle mission title"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 h-20"
            placeholder="Mission briefing..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({...formData, priority: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical Priority</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="battle">Battle</option>
              <option value="strategy">Strategy</option>
              <option value="reconnaissance">Reconnaissance</option>
              <option value="logistics">Logistics</option>
              <option value="diplomacy">Diplomacy</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty (1-10)</label>
            <input
              type="number"
              min="1"
              max="10"
              value={formData.estimated_difficulty}
              onChange={(e) => setFormData({...formData, estimated_difficulty: parseInt(e.target.value)})}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Campaign</label>
            <select
              value={formData.project_id}
              onChange={(e) => setFormData({...formData, project_id: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Independent Mission</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Due Date (Optional)</label>
          <input
            type="date"
            value={formData.due_date}
            onChange={(e) => setFormData({...formData, due_date: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="flex gap-3 justify-end pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl hover:from-purple-600 hover:to-indigo-700 transition-all duration-200"
          >
            Deploy Battle Mission
          </button>
        </div>
      </form>
    </Modal>
  );
};

// Project Modal Component
const ProjectModal = ({ isOpen, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#8B5CF6'
  });

  const colors = [
    '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', 
    '#EF4444', '#8B5CF6', '#6366F1', '#06B6D4'
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({ name: '', description: '', color: '#8B5CF6' });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Campaign">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Campaign Name</label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Enter campaign name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 h-20"
            placeholder="Campaign objectives..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Color Theme</label>
          <div className="flex gap-3 flex-wrap">
            {colors.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => setFormData({...formData, color})}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  formData.color === color ? 'border-gray-800 scale-110' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
          >
            Create Campaign
          </button>
        </div>
      </form>
    </Modal>
  );
};

// Main App Component
function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;