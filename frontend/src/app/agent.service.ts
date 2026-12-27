
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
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

  private readonly apiUrl = '/api';

  private readonly headers = new HttpHeaders({
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
  });

  discover(): Observable<{
    network: string;
    version: string;
    agents: Agent[];
  }> {
    return this.http.get<{
      network: string;
      version: string;
      agents: Agent[];
    }>(`${this.apiUrl}/discover`, {
      headers: this.headers
    });
  }

  communicate(agentId: string, message: string): Observable<AgentReply> {
    return this.http.post<AgentReply>(
      `${this.apiUrl}/communicate`,
      {
        agent_id: agentId,
        message
      },
      { headers: this.headers }
    );
  }

  orchestrate(task: string): Observable<WorkflowReply> {
    return this.http.post<WorkflowReply>(
      `${this.apiUrl}/orchestrate`,
      { task },
      { headers: this.headers }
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
      `${this.apiUrl}/verify`,
      { agent_id: agentId },
      { headers: this.headers }
    );
  }
}
