from sqlalchemy import create_engine, Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from datetime import datetime

DATABASE_URL = "sqlite:///./handyman.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    sessions = relationship("RepairSession", back_populates="user")

class RepairSession(Base):
    __tablename__ = "repair_sessions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    problem_description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="sessions")
    ai_response = relationship("AIResponse", back_populates="session", uselist=False)

class Image(Base):
    __tablename__ = "images"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("repair_sessions.id"))
    file_path = Column(String)

class AIResponse(Base):
    __tablename__ = "ai_responses"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("repair_sessions.id"))
    detected_problem = Column(String)
    confidence = Column(Integer)
    possible_causes = Column(Text)
    difficulty = Column(String)
    safety_level = Column(String)
    tools_required = Column(Text)
    repair_steps = Column(Text)
    session = relationship("RepairSession", back_populates="ai_response")

class MaintenanceTask(Base):
    __tablename__ = "maintenance_tasks"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    task_name = Column(String)
    frequency = Column(String)
    last_completed = Column(DateTime)

# Create tables
Base.metadata.create_all(bind=engine)
