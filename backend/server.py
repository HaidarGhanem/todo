from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from enum import Enum


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Enums
class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress" 
    COMPLETED = "completed"

class TaskCategory(str, Enum):
    BATTLE = "battle"
    STRATEGY = "strategy"
    RECONNAISSANCE = "reconnaissance"
    LOGISTICS = "logistics"
    DIPLOMACY = "diplomacy"

class TerritoryType(str, Enum):
    VILLAGE = "village"
    TOWN = "town"
    CITY = "city"
    FORTRESS = "fortress"
    CAPITAL = "capital"


# Models
class Task(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.TODO
    category: TaskCategory = TaskCategory.BATTLE
    estimated_difficulty: int = Field(default=1, ge=1, le=10)  # 1-10 scale
    actual_time_spent: int = Field(default=0)  # minutes
    skill_points: int = Field(default=0)  # calculated based on difficulty
    territory_reward: Optional[str] = None  # territory unlocked on completion
    project_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    due_date: Optional[datetime] = None

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.MEDIUM
    category: TaskCategory = TaskCategory.BATTLE
    estimated_difficulty: int = Field(default=1, ge=1, le=10)
    due_date: Optional[datetime] = None
    project_id: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    category: Optional[TaskCategory] = None
    estimated_difficulty: Optional[int] = None
    actual_time_spent: Optional[int] = None
    due_date: Optional[datetime] = None

class Project(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    color: str = Field(default="#8B5CF6")  # Purple default
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    total_tasks: int = Field(default=0)
    completed_tasks: int = Field(default=0)

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    color: str = Field(default="#8B5CF6")

class Territory(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: TerritoryType
    position_x: float  # Map coordinates
    position_y: float
    is_conquered: bool = Field(default=False)
    conquered_at: Optional[datetime] = None
    required_skill_points: int
    unlock_task_id: Optional[str] = None
    description: str

class UserStats(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    total_skill_points: int = Field(default=0)
    territories_conquered: int = Field(default=0)
    total_tasks_completed: int = Field(default=0)
    battle_expertise: int = Field(default=0)
    strategy_expertise: int = Field(default=0)
    reconnaissance_expertise: int = Field(default=0)
    logistics_expertise: int = Field(default=0)
    diplomacy_expertise: int = Field(default=0)
    current_streak: int = Field(default=0)
    longest_streak: int = Field(default=0)
    last_activity: Optional[datetime] = None
    level: int = Field(default=1)
    experience_points: int = Field(default=0)

# Utility functions
def calculate_skill_points(difficulty: int, time_spent: int) -> int:
    """Calculate skill points based on task difficulty and time spent"""
    base_points = difficulty * 10
    time_bonus = min(time_spent // 30, 20)  # Max 20 bonus points for time
    return base_points + time_bonus

def calculate_level(experience_points: int) -> int:
    """Calculate user level based on experience points"""
    return min((experience_points // 1000) + 1, 100)

def get_territory_for_task(difficulty: int, category: TaskCategory) -> Dict[str, Any]:
    """Determine territory reward based on task properties"""
    territory_rewards = {
        1: {"type": TerritoryType.VILLAGE, "points": 50},
        2: {"type": TerritoryType.VILLAGE, "points": 75},
        3: {"type": TerritoryType.VILLAGE, "points": 100},
        4: {"type": TerritoryType.TOWN, "points": 150},
        5: {"type": TerritoryType.TOWN, "points": 200},
        6: {"type": TerritoryType.TOWN, "points": 250},
        7: {"type": TerritoryType.CITY, "points": 350},
        8: {"type": TerritoryType.CITY, "points": 450},
        9: {"type": TerritoryType.FORTRESS, "points": 600},
        10: {"type": TerritoryType.CAPITAL, "points": 1000},
    }
    return territory_rewards.get(difficulty, {"type": TerritoryType.VILLAGE, "points": 50})


# Routes
@api_router.get("/")
async def root():
    return {"message": "War Commander's Task Management System Ready!"}

# Task Management Routes
@api_router.post("/tasks", response_model=Task)
async def create_task(task: TaskCreate):
    task_dict = task.dict()
    task_obj = Task(**task_dict)
    
    # Calculate skill points and territory reward
    territory_info = get_territory_for_task(task_obj.estimated_difficulty, task_obj.category)
    task_obj.skill_points = territory_info["points"]
    
    await db.tasks.insert_one(task_obj.dict())
    
    # Update project task count if this is a project task
    if task_obj.project_id:
        await db.projects.update_one(
            {"id": task_obj.project_id},
            {"$inc": {"total_tasks": 1}}
        )
    
    return task_obj

@api_router.get("/tasks", response_model=List[Task])
async def get_tasks(project_id: Optional[str] = None, status: Optional[TaskStatus] = None):
    filter_dict = {}
    if project_id:
        filter_dict["project_id"] = project_id
    if status:
        filter_dict["status"] = status
    
    tasks = await db.tasks.find(filter_dict).sort("created_at", -1).to_list(1000)
    return [Task(**task) for task in tasks]

@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return Task(**task)

@api_router.put("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, task_update: TaskUpdate):
    update_dict = {k: v for k, v in task_update.dict().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Handle task completion
    if update_dict.get("status") == TaskStatus.COMPLETED:
        update_dict["completed_at"] = datetime.utcnow()
        
        # Get current task to calculate final skill points
        current_task = await db.tasks.find_one({"id": task_id})
        if current_task:
            difficulty = current_task.get("estimated_difficulty", 1)
            time_spent = update_dict.get("actual_time_spent", current_task.get("actual_time_spent", 0))
            final_skill_points = calculate_skill_points(difficulty, time_spent)
            update_dict["skill_points"] = final_skill_points
            
            # Update user stats
            await update_user_stats_on_completion(current_task, final_skill_points)
            
            # Update project completion count
            if current_task.get("project_id"):
                await db.projects.update_one(
                    {"id": current_task["project_id"]},
                    {"$inc": {"completed_tasks": 1}}
                )
    
    result = await db.tasks.update_one({"id": task_id}, {"$set": update_dict})
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    updated_task = await db.tasks.find_one({"id": task_id})
    return Task(**updated_task)

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Update project task count
    if task.get("project_id"):
        decrement = {"total_tasks": 1}
        if task.get("status") == TaskStatus.COMPLETED:
            decrement["completed_tasks"] = 1
        await db.projects.update_one(
            {"id": task["project_id"]},
            {"$inc": {k: -v for k, v in decrement.items()}}
        )
    
    await db.tasks.delete_one({"id": task_id})
    return {"message": "Task deleted successfully"}

# Project Management Routes
@api_router.post("/projects", response_model=Project)
async def create_project(project: ProjectCreate):
    project_dict = project.dict()
    project_obj = Project(**project_dict)
    await db.projects.insert_one(project_obj.dict())
    return project_obj

@api_router.get("/projects", response_model=List[Project])
async def get_projects():
    projects = await db.projects.find().sort("created_at", -1).to_list(1000)
    return [Project(**project) for project in projects]

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return Project(**project)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Delete all tasks in this project
    await db.tasks.delete_many({"project_id": project_id})
    await db.projects.delete_one({"id": project_id})
    return {"message": "Project and all associated tasks deleted successfully"}

# Statistics and Analytics Routes
@api_router.get("/stats", response_model=UserStats)
async def get_user_stats():
    stats = await db.user_stats.find_one({})
    if not stats:
        # Create default stats
        default_stats = UserStats()
        await db.user_stats.insert_one(default_stats.dict())
        return default_stats
    return UserStats(**stats)

@api_router.get("/analytics")
async def get_analytics():
    """Get comprehensive analytics data"""
    # Get basic counts
    total_tasks = await db.tasks.count_documents({})
    completed_tasks = await db.tasks.count_documents({"status": TaskStatus.COMPLETED})
    projects_count = await db.projects.count_documents({})
    
    # Get task distribution by category
    pipeline = [
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    category_distribution = await db.tasks.aggregate(pipeline).to_list(100)
    
    # Get completion rate by priority
    priority_pipeline = [
        {"$group": {
            "_id": "$priority", 
            "total": {"$sum": 1},
            "completed": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}}
        }},
        {"$project": {
            "priority": "$_id",
            "total": 1,
            "completed": 1,
            "completion_rate": {"$divide": ["$completed", "$total"]}
        }}
    ]
    priority_stats = await db.tasks.aggregate(priority_pipeline).to_list(100)
    
    # Get recent activity (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_completed = await db.tasks.count_documents({
        "status": TaskStatus.COMPLETED,
        "completed_at": {"$gte": week_ago}
    })
    
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "completion_rate": completed_tasks / total_tasks if total_tasks > 0 else 0,
        "projects_count": projects_count,
        "category_distribution": category_distribution,
        "priority_stats": priority_stats,
        "recent_completed": recent_completed
    }

# Territory and Gamification Routes
@api_router.get("/territories", response_model=List[Territory])
async def get_territories():
    territories = await db.territories.find().to_list(1000)
    if not territories:
        # Initialize default territories
        await initialize_default_territories()
        territories = await db.territories.find().to_list(1000)
    return [Territory(**territory) for territory in territories]

@api_router.post("/territories/{territory_id}/conquer")
async def conquer_territory(territory_id: str, task_id: str):
    """Conquer a territory by completing a task"""
    # Verify task is completed
    task = await db.tasks.find_one({"id": task_id, "status": TaskStatus.COMPLETED})
    if not task:
        raise HTTPException(status_code=400, detail="Task must be completed to conquer territory")
    
    # Update territory
    result = await db.territories.update_one(
        {"id": territory_id},
        {"$set": {
            "is_conquered": True,
            "conquered_at": datetime.utcnow(),
            "unlock_task_id": task_id
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Territory not found")
    
    # Update user stats
    await db.user_stats.update_one(
        {},
        {"$inc": {"territories_conquered": 1}},
        upsert=True
    )
    
    return {"message": "Territory conquered successfully!"}


async def update_user_stats_on_completion(task: dict, skill_points: int):
    """Update user statistics when a task is completed"""
    category = task.get("category", "battle")
    expertise_field = f"{category}_expertise"
    
    # Separate increment and set operations
    inc_dict = {
        "total_skill_points": skill_points,
        "total_tasks_completed": 1,
        "experience_points": skill_points,
        expertise_field: skill_points
    }
    
    set_dict = {
        "last_activity": datetime.utcnow()
    }
    
    # Update streak logic
    stats = await db.user_stats.find_one({})
    if stats:
        last_activity = stats.get("last_activity")
        current_streak = stats.get("current_streak", 0)
        
        if last_activity and (datetime.utcnow() - last_activity).days <= 1:
            new_streak = current_streak + 1
            inc_dict["current_streak"] = 1  # Increment by 1
            if new_streak > stats.get("longest_streak", 0):
                set_dict["longest_streak"] = new_streak
        else:
            set_dict["current_streak"] = 1
    else:
        set_dict["current_streak"] = 1
        set_dict["longest_streak"] = 1
    
    update_operations = {"$inc": inc_dict, "$set": set_dict}
    
    await db.user_stats.update_one(
        {},
        update_operations,
        upsert=True
    )
    
    # Update level based on experience
    updated_stats = await db.user_stats.find_one({})
    if updated_stats:
        new_level = calculate_level(updated_stats["experience_points"])
        await db.user_stats.update_one(
            {},
            {"$set": {"level": new_level}}
        )

async def initialize_default_territories():
    """Initialize the default territory map"""
    default_territories = [
        Territory(name="Humble Village", type=TerritoryType.VILLAGE, position_x=0.2, position_y=0.8, required_skill_points=0, description="Your starting point in the conquest"),
        Territory(name="Riverside Hamlet", type=TerritoryType.VILLAGE, position_x=0.3, position_y=0.7, required_skill_points=100, description="A peaceful village by the river"),
        Territory(name="Market Town", type=TerritoryType.TOWN, position_x=0.5, position_y=0.6, required_skill_points=250, description="A bustling commercial center"),
        Territory(name="Hill Fortress", type=TerritoryType.FORTRESS, position_x=0.4, position_y=0.4, required_skill_points=500, description="A strategic military stronghold"),
        Territory(name="Trading City", type=TerritoryType.CITY, position_x=0.7, position_y=0.5, required_skill_points=750, description="A wealthy metropolitan area"),
        Territory(name="Mountain Keep", type=TerritoryType.FORTRESS, position_x=0.8, position_y=0.3, required_skill_points=1000, description="An impregnable mountain fortress"),
        Territory(name="Royal Capital", type=TerritoryType.CAPITAL, position_x=0.5, position_y=0.2, required_skill_points=1500, description="The crown jewel of the realm"),
    ]
    
    for territory in default_territories:
        await db.territories.insert_one(territory.dict())


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()