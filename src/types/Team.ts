export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string | null;
  avatar: string | null; // avatar color or initial
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMemberPayload {
  name: string;
  role: string;
  email?: string | null;
  avatar?: string | null;
  isActive?: boolean;
}
