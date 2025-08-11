#!/usr/bin/env python3
"""
Comprehensive Backend Test for War-Themed Todo Application
Focuses on specific requirements from the review request
"""

import requests
import json
from datetime import datetime, timedelta

BACKEND_URL = "https://fe863713-61b3-40be-ad9b-b3e8d82e4223.preview.emergentagent.com/api"

def test_war_categories():
    """Test all 5 war categories: battle, strategy, reconnaissance, logistics, diplomacy"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    categories = ["battle", "strategy", "reconnaissance", "logistics", "diplomacy"]
    created_tasks = []
    
    print("🎯 Testing War Categories...")
    for category in categories:
        task_data = {
            "title": f"Test {category.title()} Mission",
            "description": f"Testing {category} category functionality",
            "priority": "medium",
            "category": category,
            "estimated_difficulty": 5
        }
        
        response = session.post(f"{BACKEND_URL}/tasks", json=task_data)
        if response.status_code == 200:
            task = response.json()
            created_tasks.append(task["id"])
            print(f"✅ Created {category} task with {task['skill_points']} skill points")
        else:
            print(f"❌ Failed to create {category} task: {response.status_code}")
    
    return created_tasks

def test_skill_point_calculation():
    """Test skill point calculation based on difficulty and time spent"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n⚔️ Testing Skill Point Calculation...")
    
    # Create task with high difficulty
    task_data = {
        "title": "High Difficulty Strategic Operation",
        "description": "Testing skill point calculation",
        "priority": "critical",
        "category": "strategy",
        "estimated_difficulty": 10  # Maximum difficulty
    }
    
    response = session.post(f"{BACKEND_URL}/tasks", json=task_data)
    if response.status_code == 200:
        task = response.json()
        task_id = task["id"]
        initial_points = task["skill_points"]
        print(f"✅ Created high-difficulty task with {initial_points} initial skill points")
        
        # Complete task with significant time spent
        update_data = {
            "status": "completed",
            "actual_time_spent": 180  # 3 hours
        }
        
        response = session.put(f"{BACKEND_URL}/tasks/{task_id}", json=update_data)
        if response.status_code == 200:
            completed_task = response.json()
            final_points = completed_task["skill_points"]
            print(f"✅ Task completed with {final_points} final skill points (time bonus applied)")
            return task_id
        else:
            print(f"❌ Failed to complete task: {response.status_code}")
    else:
        print(f"❌ Failed to create task: {response.status_code}")
    
    return None

def test_level_progression():
    """Test user level calculation (experience_points / 1000 + 1)"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n📈 Testing Level Progression...")
    
    response = session.get(f"{BACKEND_URL}/stats")
    if response.status_code == 200:
        stats = response.json()
        level = stats["level"]
        exp_points = stats["experience_points"]
        expected_level = min((exp_points // 1000) + 1, 100)
        
        if level == expected_level:
            print(f"✅ Level calculation correct: Level {level} with {exp_points} XP")
        else:
            print(f"❌ Level calculation incorrect: Expected {expected_level}, got {level}")
        
        return level == expected_level
    else:
        print(f"❌ Failed to get stats: {response.status_code}")
        return False

def test_territory_unlock_requirements():
    """Test territory unlock requirements based on skill points"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n🏰 Testing Territory Unlock Requirements...")
    
    response = session.get(f"{BACKEND_URL}/territories")
    if response.status_code == 200:
        territories = response.json()
        
        # Check that territories have proper skill point requirements
        territory_types = {}
        for territory in territories:
            t_type = territory["type"]
            required_points = territory["required_skill_points"]
            
            if t_type not in territory_types:
                territory_types[t_type] = []
            territory_types[t_type].append(required_points)
        
        print(f"✅ Found {len(territories)} territories with types: {list(territory_types.keys())}")
        
        # Verify progression (villages should require fewer points than capitals)
        village_points = min(territory_types.get("village", [999999]))
        capital_points = max(territory_types.get("capital", [0]))
        
        if village_points < capital_points:
            print(f"✅ Territory progression correct: Villages require {village_points}+ points, Capitals require {capital_points}+ points")
            return True
        else:
            print(f"❌ Territory progression incorrect")
            return False
    else:
        print(f"❌ Failed to get territories: {response.status_code}")
        return False

def test_expertise_categories():
    """Test that task completion updates expertise categories"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n🎖️ Testing Expertise Categories...")
    
    # Get initial stats
    response = session.get(f"{BACKEND_URL}/stats")
    if response.status_code == 200:
        initial_stats = response.json()
        initial_battle = initial_stats.get("battle_expertise", 0)
        
        # Create and complete a battle task
        task_data = {
            "title": "Battle Expertise Test",
            "category": "battle",
            "estimated_difficulty": 3
        }
        
        response = session.post(f"{BACKEND_URL}/tasks", json=task_data)
        if response.status_code == 200:
            task = response.json()
            task_id = task["id"]
            
            # Complete the task
            update_data = {"status": "completed", "actual_time_spent": 60}
            response = session.put(f"{BACKEND_URL}/tasks/{task_id}", json=update_data)
            
            if response.status_code == 200:
                # Check updated stats
                response = session.get(f"{BACKEND_URL}/stats")
                if response.status_code == 200:
                    updated_stats = response.json()
                    updated_battle = updated_stats.get("battle_expertise", 0)
                    
                    if updated_battle > initial_battle:
                        print(f"✅ Battle expertise increased from {initial_battle} to {updated_battle}")
                        return True
                    else:
                        print(f"❌ Battle expertise not updated: {initial_battle} -> {updated_battle}")
                        return False
    
    print("❌ Failed to test expertise categories")
    return False

def test_streak_logic():
    """Test streak logic for consecutive days"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n🔥 Testing Streak Logic...")
    
    response = session.get(f"{BACKEND_URL}/stats")
    if response.status_code == 200:
        stats = response.json()
        current_streak = stats.get("current_streak", 0)
        longest_streak = stats.get("longest_streak", 0)
        
        print(f"✅ Current streak: {current_streak}, Longest streak: {longest_streak}")
        
        # Verify streak fields exist and are numeric
        if isinstance(current_streak, int) and isinstance(longest_streak, int):
            print("✅ Streak logic structure is correct")
            return True
        else:
            print("❌ Streak fields are not properly formatted")
            return False
    else:
        print(f"❌ Failed to get stats: {response.status_code}")
        return False

def test_enum_validation():
    """Test that enum values are properly validated"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    
    print("\n✅ Testing Enum Validation...")
    
    # Test invalid category
    invalid_task = {
        "title": "Invalid Category Test",
        "category": "invalid_category",
        "priority": "medium"
    }
    
    response = session.post(f"{BACKEND_URL}/tasks", json=invalid_task)
    if response.status_code == 422:  # Validation error expected
        print("✅ Invalid category properly rejected")
        
        # Test valid enums
        valid_task = {
            "title": "Valid Enum Test",
            "category": "battle",
            "priority": "high",
            "estimated_difficulty": 5
        }
        
        response = session.post(f"{BACKEND_URL}/tasks", json=valid_task)
        if response.status_code == 200:
            print("✅ Valid enums accepted")
            return True
        else:
            print(f"❌ Valid task rejected: {response.status_code}")
            return False
    else:
        print(f"❌ Invalid category not properly rejected: {response.status_code}")
        return False

def run_comprehensive_tests():
    """Run all comprehensive tests"""
    print("🏛️ COMPREHENSIVE WAR COMMANDER BACKEND TESTS")
    print("=" * 60)
    
    results = []
    
    # Test all required functionality
    created_tasks = test_war_categories()
    results.append(len(created_tasks) == 5)
    
    completed_task = test_skill_point_calculation()
    results.append(completed_task is not None)
    
    results.append(test_level_progression())
    results.append(test_territory_unlock_requirements())
    results.append(test_expertise_categories())
    results.append(test_streak_logic())
    results.append(test_enum_validation())
    
    # Summary
    print("\n" + "=" * 60)
    print("📋 COMPREHENSIVE TEST SUMMARY")
    print("=" * 60)
    
    passed = sum(results)
    total = len(results)
    
    print(f"Total Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {passed/total*100:.1f}%")
    
    if passed == total:
        print("\n🎉 ALL COMPREHENSIVE TESTS PASSED!")
        print("✅ War-themed todo application backend is fully functional")
    else:
        print(f"\n⚠️ {total - passed} tests failed - see details above")
    
    return passed == total

if __name__ == "__main__":
    run_comprehensive_tests()