
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Agent {
  id: string; name: string; description: string; capabilities: string[];
  demo_trust_score?: number;
}
export interface AgentReply { agent_id: string; agent_name: string; response: string; }
export interface WorkflowReply { task: string; agent_results: AgentReply[]; final_response: string; }

@Injectable({ providedIn: 'root' })
export class AgentService {
  private http = inject(HttpClient);
  discover(): Observable<{ network: string; agents: Agent[] }> {
    return this.http.get<{ network: string; agents: Agent[] }>('/api/discover');
  }
  communicate(agentId: string, message: string): Observable<AgentReply> {
    return this.http.post<AgentReply>('/api/communicate', { agent_id: agentId, message });
  }
  orchestrate(task: string): Observable<WorkflowReply> {
    return this.http.post<WorkflowReply>('/api/orchestrate', { task });
  }
  verify(agentId: string): Observable<{verified:boolean; trust_score:number; reason:string}> {
    return this.http.post<{verified:boolean; trust_score:number; reason:string}>('/api/verify', { agent_id: agentId });
  }
}
