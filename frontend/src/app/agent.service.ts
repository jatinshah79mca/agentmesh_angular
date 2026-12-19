
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Agent {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  demo_trust_score?: number;
}

export interface AgentReply {
  agent_id: string;
  agent_name: string;
  response: string;
}

export interface WorkflowReply {
  task: string;
  agent_results: AgentReply[];
  final_response: string;
}

@Injectable({ providedIn: 'root' })
export class AgentService {

  private http = inject(HttpClient);

  // Production FastAPI backend hosted on Render
 private readonly apiUrl =
  'https://agentmesh-angular.onrender.com/api';

    discover(): Observable<{ network: string; agents: Agent[] }> {
    return this.http.get<{ network: string; agents: Agent[] }>(
        `${this.apiUrl}/discover`,
        {
        headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
        }
        }
    );
    }

  communicate(agentId: string, message: string): Observable<AgentReply> {
    return this.http.post<AgentReply>(
      `${this.apiUrl}/api/communicate`,
      {
        agent_id: agentId,
        message
      }
    );
  }

  orchestrate(task: string): Observable<WorkflowReply> {
    return this.http.post<WorkflowReply>(
      `${this.apiUrl}/api/orchestrate`,
      { task }
    );
  }

  verify(agentId: string): Observable<{
    verified: boolean;
    trust_score: number;
    reason: string;
  }> {
    return this.http.post<{
      verified: boolean;
      trust_score: number;
      reason: string;
    }>(
      `${this.apiUrl}/api/verify`,
      { agent_id: agentId }
    );
  }
}
