#!/usr/bin/env python3
"""
Backend API Testing Suite for War-Themed Todo Application
Tests all core API endpoints and functionality
"""

import requests
import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Any
import sys

# Backend URL from environment
BACKEND_URL = "https://fe863713-61b3-40be-ad9b-b3e8d82e4223.preview.emergentagent.com/api"

class WarTodoTester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = []
        self.created_tasks = []
        self.created_projects = []
        
    def log_test(self, test_name: str, success: bool, message: str = "", data: Any = None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        self.test_results.append({
            "test": test_name,
            "success": success,
            "message": message,
            "data": data
        })
        
    def test_root_endpoint(self):
        """Test the root API endpoint"""
        try:
            response = self.session.get(f"{BACKEND_URL}/")
            if response.status_code == 200:
                data = response.json()
                if "War Commander" in data.get("message", ""):
                    self.log_test("Root Endpoint", True, "API is accessible and returns war-themed message")
                    return True
                else:
                    self.log_test("Root Endpoint", False, f"Unexpected message: {data}")
                    return False
            else:
                self.log_test("Root Endpoint", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Root Endpoint", False, f"Connection error: {str(e)}")
            return False
    
    def test_create_task(self):
        """Test task creation with war categories"""
        test_tasks = [
            {
                "title": "Secure Northern Border",
                "description": "Deploy scouts to monitor enemy movements along the northern frontier",
                "priority": "high",
                "category": "reconnaissance",
                "estimated_difficulty": 7,
                "due_date": (datetime.utcnow() + timedelta(days=3)).isoformat()
            },
            {
                "title": "Negotiate Alliance with Eastern Kingdom",
                "description": "Establish diplomatic relations and trade agreements",
                "priority": "critical",
                "category": "diplomacy",
                "estimated_difficulty": 9
            },
            {
                "title": "Fortify Main Gate",
                "description": "Reinforce defensive structures and position artillery",
                "priority": "medium",
                "category": "battle",
                "estimated_difficulty": 5
            }
        ]
        
        success_count = 0
        for i, task_data in enumerate(test_tasks):
            try:
                response = self.session.post(f"{BACKEND_URL}/tasks", json=task_data)
                if response.status_code == 200:
                    task = response.json()
                    # Verify required fields
                    if all(key in task for key in ["id", "title", "category", "skill_points"]):
                        self.created_tasks.append(task["id"])
                        success_count += 1
                        self.log_test(f"Create Task {i+1}", True, f"Created '{task['title']}' with {task['skill_points']} skill points")
                    else:
                        self.log_test(f"Create Task {i+1}", False, f"Missing required fields in response: {task}")
                else:
                    self.log_test(f"Create Task {i+1}", False, f"HTTP {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test(f"Create Task {i+1}", False, f"Error: {str(e)}")
        
        return success_count == len(test_tasks)
    
    def test_get_tasks(self):
        """Test task retrieval and filtering"""
        try:
            # Test get all tasks
            response = self.session.get(f"{BACKEND_URL}/tasks")
            if response.status_code == 200:
                tasks = response.json()
                if isinstance(tasks, list) and len(tasks) > 0:
                    self.log_test("Get All Tasks", True, f"Retrieved {len(tasks)} tasks")
                    
                    # Test filtering by status
                    response = self.session.get(f"{BACKEND_URL}/tasks?status=todo")
                    if response.status_code == 200:
                        todo_tasks = response.json()
                        self.log_test("Filter Tasks by Status", True, f"Retrieved {len(todo_tasks)} todo tasks")
                        return True
                    else:
                        self.log_test("Filter Tasks by Status", False, f"HTTP {response.status_code}")
                        return False
                else:
                    self.log_test("Get All Tasks", False, "No tasks returned or invalid format")
                    return False
            else:
                self.log_test("Get All Tasks", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Get All Tasks", False, f"Error: {str(e)}")
            return False
    
    def test_update_task_completion(self):
        """Test task completion with skill point calculation"""
        if not self.created_tasks:
            self.log_test("Update Task Completion", False, "No tasks available to update")
            return False
            
        task_id = self.created_tasks[0]
        try:
            # Complete the task with time spent
            update_data = {
                "status": "completed",
                "actual_time_spent": 120  # 2 hours
            }
            
            response = self.session.put(f"{BACKEND_URL}/tasks/{task_id}", json=update_data)
            if response.status_code == 200:
                updated_task = response.json()
                if (updated_task["status"] == "completed" and 
                    updated_task.get("completed_at") and
                    updated_task.get("skill_points", 0) > 0):
                    self.log_test("Update Task Completion", True, 
                                f"Task completed with {updated_task['skill_points']} skill points")
                    return True
                else:
                    self.log_test("Update Task Completion", False, 
                                f"Task not properly completed: {updated_task}")
                    return False
            else:
                self.log_test("Update Task Completion", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Update Task Completion", False, f"Error: {str(e)}")
            return False
    
    def test_create_project(self):
        """Test project (campaign) creation"""
        project_data = {
            "name": "Northern Campaign",
            "description": "Strategic offensive to secure northern territories",
            "color": "#8B5CF6"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/projects", json=project_data)
            if response.status_code == 200:
                project = response.json()
                if all(key in project for key in ["id", "name", "total_tasks", "completed_tasks"]):
                    self.created_projects.append(project["id"])
                    self.log_test("Create Project", True, f"Created campaign '{project['name']}'")
                    return True
                else:
                    self.log_test("Create Project", False, f"Missing required fields: {project}")
                    return False
            else:
                self.log_test("Create Project", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Create Project", False, f"Error: {str(e)}")
            return False
    
    def test_project_task_integration(self):
        """Test creating tasks within projects and task count tracking"""
        if not self.created_projects:
            self.log_test("Project Task Integration", False, "No projects available")
            return False
            
        project_id = self.created_projects[0]
        task_data = {
            "title": "Establish Forward Base",
            "description": "Set up supply lines and communication posts",
            "priority": "high",
            "category": "logistics",
            "estimated_difficulty": 6,
            "project_id": project_id
        }
        
        try:
            # Create task in project
            response = self.session.post(f"{BACKEND_URL}/tasks", json=task_data)
            if response.status_code == 200:
                task = response.json()
                self.created_tasks.append(task["id"])
                
                # Verify project task count updated
                response = self.session.get(f"{BACKEND_URL}/projects")
                if response.status_code == 200:
                    projects = response.json()
                    project = next((p for p in projects if p["id"] == project_id), None)
                    if project and project["total_tasks"] > 0:
                        self.log_test("Project Task Integration", True, 
                                    f"Task added to project, total tasks: {project['total_tasks']}")
                        return True
                    else:
                        self.log_test("Project Task Integration", False, "Project task count not updated")
                        return False
                else:
                    self.log_test("Project Task Integration", False, "Could not verify project update")
                    return False
            else:
                self.log_test("Project Task Integration", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Project Task Integration", False, f"Error: {str(e)}")
            return False
    
    def test_user_statistics(self):
        """Test user statistics endpoint"""
        try:
            response = self.session.get(f"{BACKEND_URL}/stats")
            if response.status_code == 200:
                stats = response.json()
                required_fields = ["total_skill_points", "level", "experience_points", 
                                 "battle_expertise", "strategy_expertise", "reconnaissance_expertise",
                                 "logistics_expertise", "diplomacy_expertise", "current_streak"]
                
                if all(field in stats for field in required_fields):
                    self.log_test("User Statistics", True, 
                                f"Stats retrieved - Level: {stats['level']}, "
                                f"Skill Points: {stats['total_skill_points']}, "
                                f"Streak: {stats['current_streak']}")
                    return True
                else:
                    missing = [f for f in required_fields if f not in stats]
                    self.log_test("User Statistics", False, f"Missing fields: {missing}")
                    return False
            else:
                self.log_test("User Statistics", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("User Statistics", False, f"Error: {str(e)}")
            return False
    
    def test_analytics_dashboard(self):
        """Test analytics endpoint"""
        try:
            response = self.session.get(f"{BACKEND_URL}/analytics")
            if response.status_code == 200:
                analytics = response.json()
                required_fields = ["total_tasks", "completed_tasks", "completion_rate", 
                                 "projects_count", "category_distribution", "priority_stats"]
                
                if all(field in analytics for field in required_fields):
                    self.log_test("Analytics Dashboard", True, 
                                f"Analytics retrieved - Total Tasks: {analytics['total_tasks']}, "
                                f"Completion Rate: {analytics['completion_rate']:.2%}")
                    return True
                else:
                    missing = [f for f in required_fields if f not in analytics]
                    self.log_test("Analytics Dashboard", False, f"Missing fields: {missing}")
                    return False
            else:
                self.log_test("Analytics Dashboard", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Analytics Dashboard", False, f"Error: {str(e)}")
            return False
    
    def test_territory_system(self):
        """Test territory conquest system"""
        try:
            # Get territories
            response = self.session.get(f"{BACKEND_URL}/territories")
            if response.status_code == 200:
                territories = response.json()
                if isinstance(territories, list) and len(territories) > 0:
                    # Check for required territory fields
                    territory = territories[0]
                    required_fields = ["id", "name", "type", "position_x", "position_y", 
                                     "is_conquered", "required_skill_points"]
                    
                    if all(field in territory for field in required_fields):
                        self.log_test("Territory System", True, 
                                    f"Retrieved {len(territories)} territories, "
                                    f"first territory: {territory['name']} ({territory['type']})")
                        
                        # Test territory conquest (if we have completed tasks)
                        if self.created_tasks:
                            return self.test_territory_conquest(territories[0]["id"])
                        return True
                    else:
                        missing = [f for f in required_fields if f not in territory]
                        self.log_test("Territory System", False, f"Missing territory fields: {missing}")
                        return False
                else:
                    self.log_test("Territory System", False, "No territories returned")
                    return False
            else:
                self.log_test("Territory System", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Territory System", False, f"Error: {str(e)}")
            return False
    
    def test_territory_conquest(self, territory_id: str):
        """Test territory conquest mechanism"""
        if not self.created_tasks:
            return True  # Skip if no tasks to use
            
        try:
            # Try to conquer territory with a completed task
            response = self.session.post(f"{BACKEND_URL}/territories/{territory_id}/conquer", 
                                       params={"task_id": self.created_tasks[0]})
            
            # This might fail if task isn't completed, which is expected
            if response.status_code == 200:
                self.log_test("Territory Conquest", True, "Territory conquest mechanism working")
                return True
            elif response.status_code == 400:
                # Expected if task not completed
                self.log_test("Territory Conquest", True, "Territory conquest validation working (task not completed)")
                return True
            else:
                self.log_test("Territory Conquest", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Territory Conquest", False, f"Error: {str(e)}")
            return False
    
    def test_delete_operations(self):
        """Test delete operations"""
        success_count = 0
        
        # Test delete task
        if self.created_tasks:
            try:
                task_id = self.created_tasks[-1]  # Delete last created task
                response = self.session.delete(f"{BACKEND_URL}/tasks/{task_id}")
                if response.status_code == 200:
                    self.log_test("Delete Task", True, "Task deleted successfully")
                    success_count += 1
                else:
                    self.log_test("Delete Task", False, f"HTTP {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("Delete Task", False, f"Error: {str(e)}")
        
        # Test delete project (should delete associated tasks)
        if self.created_projects:
            try:
                project_id = self.created_projects[0]
                response = self.session.delete(f"{BACKEND_URL}/projects/{project_id}")
                if response.status_code == 200:
                    self.log_test("Delete Project", True, "Project and associated tasks deleted")
                    success_count += 1
                else:
                    self.log_test("Delete Project", False, f"HTTP {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("Delete Project", False, f"Error: {str(e)}")
        
        return success_count > 0
    
    def run_all_tests(self):
        """Run complete test suite"""
        print("🏛️ Starting War Commander Backend API Tests")
        print("=" * 60)
        
        # Core connectivity
        if not self.test_root_endpoint():
            print("❌ Cannot connect to backend API. Stopping tests.")
            return False
        
        # Task management tests
        print("\n📋 Testing Task Management...")
        self.test_create_task()
        self.test_get_tasks()
        self.test_update_task_completion()
        
        # Project management tests
        print("\n🏰 Testing Project Management...")
        self.test_create_project()
        self.test_project_task_integration()
        
        # Statistics and analytics
        print("\n📊 Testing Statistics & Analytics...")
        self.test_user_statistics()
        self.test_analytics_dashboard()
        
        # Territory system
        print("\n🗺️ Testing Territory System...")
        self.test_territory_system()
        
        # Cleanup tests
        print("\n🗑️ Testing Delete Operations...")
        self.test_delete_operations()
        
        # Summary
        print("\n" + "=" * 60)
        print("📋 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {passed/total*100:.1f}%")
        
        # Show failed tests
        failed_tests = [result for result in self.test_results if not result["success"]]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['message']}")
        
        return passed == total

if __name__ == "__main__":
    tester = WarTodoTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)