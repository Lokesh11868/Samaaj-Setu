import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '../components/ui/GlassCard';
import { ClipboardList, Filter, Search, ChevronDown } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useUser } from '../store/useStore';
import { toast } from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';

type BackendStatus = 'reported' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected';

interface Assignment {
  id: string;
  title: string;
  priority: 'Low' | 'Medium' | 'High';
  ward: string;
  status: BackendStatus;
  issueTicketId?: string;
  citizenTicketId?: string;
}

const StaffAssignments: React.FC = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, BackendStatus>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, any>>({});
  const [assigneeMap, setAssigneeMap] = useState<Record<string, string | null>>({});
  const user = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialWard = searchParams.get('ward') || '';
  const [wardFilter, setWardFilter] = useState<string>(initialWard);
  const [primarySort, setPrimarySort] = useState<'location' | 'severity' | 'department'>('location');
  const [groupView, setGroupView] = useState<boolean>(true);

  const loadAssignments = async () => {
    setLoading(true);
    try {
      // Fetch ALL issues by paging with limit=100 (max allowed by backend)
      const allIssues: any[] = [];
      let page = 1;
      let pages = 1;
      do {
        const res = await apiFetch<{
          success: boolean;
          data: { issues: any[]; pagination: { current: number; pages: number; total: number } };
        }>(`/api/issues?limit=100&page=${page}`);
        allIssues.push(...res.data.issues);
        pages = res.data.pagination?.pages || 1;
        page += 1;
      } while (page <= pages);

      // Transform issues to assignment format
      const issuesAsAssignments: Assignment[] = allIssues.map((issue: any) => ({
        id: issue._id,
        title: issue.title,
        priority: issue.severity === 'high' ? 'High' : issue.severity === 'medium' ? 'Medium' : 'Low',
        ward: issue.location?.ward || issue.location?.city || 'Unknown',
        status: issue.status as BackendStatus,
        issueTicketId: issue.issueTicketId,
        citizenTicketId: issue.citizenTicketId,
      }));

      setAssignments(issuesAsAssignments);
    } catch (error) {
      console.error('Failed to load issues:', error);
      toast.error('Failed to load assignments');
    }
    setLoading(false);
  };

  // Assignee select (mock list for now)
  const AssigneeSelect: React.FC<{ value: string | null; onChange: (v: string | null)=>void }> = ({ value, onChange }) => {
    const staffItems = [
      { value: user?.id || 'me', label: 'You' },
      { value: 'staff-001', label: 'Alex Kumar' },
      { value: 'staff-002', label: 'Priya Shah' },
      { value: 'staff-003', label: 'Rahul Verma' },
      { value: 'staff-004', label: 'Sneha Patil' },
    ];
    const current = value ? (staffItems.find(i=>i.value===value)?.label || 'Assignee') : 'Unassigned';
    const items = [{ value: '', label: 'Unassigned' }, ...staffItems];
    return <Dropdown label={current} items={items} value={value || ''} onChange={(v)=> onChange(v || null)} />;
  };

  const ActionsMenu: React.FC<{
    saving: boolean;
    onUpdate: ()=>void;
    onAssignToMe: ()=>void;
    onUnassign: ()=>void;
    onToggleView: ()=>void;
    isExpanded: boolean;
  }> = ({ saving, onUpdate, onAssignToMe, onUnassign, onToggleView, isExpanded }) => {
    const actions = [
      { value: 'update', label: 'Update' },
      { value: 'assign', label: 'Assign to Me' },
      { value: 'unassign', label: 'Unassign' },
      { value: 'toggle', label: isExpanded ? 'Hide' : 'View' },
    ];
    return (
      <div className="sm:hidden">
        <Dropdown
          label={saving ? 'Working…' : 'Actions'}
          items={actions}
          value={''}
          onChange={(v)=>{
            if (v==='update') onUpdate();
            if (v==='assign') onAssignToMe();
            if (v==='unassign') onUnassign();
            if (v==='toggle') onToggleView();
          }}
        />
      </div>
    );
  };

  // Generic dropdown for dark UI
  const Dropdown: React.FC<{ label: string; items: { value: string; label: string }[]; value: string; onChange: (v: string)=>void }>=({ label, items, value, onChange }) =>{
    const [open, setOpen] = useState(false);
    return (
      <div className="relative">
        <button
          type="button"
          onClick={()=> setOpen(o=>!o)}
          className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white text-sm px-3 py-2 rounded-lg hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-white/10 dark:border-white/20 dark:text-white dark:hover:bg-white/15 light:bg-gray-100 light:border-gray-300 light:text-black light:hover:bg-gray-200"
        >
          {label || items.find(i=>i.value===value)?.label || 'Select'}
          <ChevronDown className="w-4 h-4 opacity-80"/>
        </button>
        {open && (
          <div className="absolute z-50 mt-2 w-56 max-h-60 overflow-auto rounded-lg border backdrop-blur-md shadow-xl border-white/20 bg-slate-800/95 dark:border-white/20 dark:bg-slate-800/95 light:border-gray-300 light:bg-white">
            {items.map(it=> (
              <button
                key={it.value}
                className={`block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-white/10 ${it.value===value ? 'text-blue-300 dark:text-blue-300 light:text-blue-600' : 'text-gray-200 dark:text-gray-200 light:text-black'} dark:hover:bg-white/10 light:hover:bg-gray-100`}
                onClick={()=>{ onChange(it.value); setOpen(false); }}
              >
                {it.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const FilterSelect: React.FC<{ value: string; onChange: (v:string)=>void }> = ({ value, onChange }) => {
    const items = [
      { value: 'all', label: 'All Status' },
      { value: 'reported', label: 'Reported' },
      { value: 'assigned', label: 'Assigned' },
      { value: 'in_progress', label: 'In Progress' },
      { value: 'resolved', label: 'Resolved' },
      { value: 'closed', label: 'Closed' },
      { value: 'rejected', label: 'Rejected' },
    ];
    const current = items.find(i=>i.value===value)?.label || 'All Status';
    return <Dropdown label={current} items={items} value={value} onChange={onChange}/>;
  };

  const PrimarySortSelect: React.FC<{ value: string; onChange: (v: 'location' | 'severity' | 'department')=>void }> = ({ value, onChange }) => {
    const items = [
      { value: 'location', label: 'Group by Location' },
      { value: 'severity', label: 'Group by Severity' },
      { value: 'department', label: 'Group by Department' },
    ];
    const current = items.find(i=>i.value===value)?.label || 'Group by Location';
    return <Dropdown label={current} items={items} value={value} onChange={(v) => onChange(v as 'location' | 'severity' | 'department')}/>;
  };

  const StatusSelect: React.FC<{ value: BackendStatus; onChange: (v: BackendStatus)=>void }> = ({ value, onChange }) => {
    const items = [
      { value: 'reported', label: 'Reported' },
      { value: 'assigned', label: 'Assigned' },
      { value: 'in_progress', label: 'In Progress' },
      { value: 'resolved', label: 'Resolved' },
      { value: 'closed', label: 'Closed' },
      { value: 'rejected', label: 'Rejected' },
    ];
    const current = items.find(i=>i.value===value)?.label || 'Select status';
    return <Dropdown label={current} items={items} value={value} onChange={(v)=> onChange(v as BackendStatus)}/>;
  };

  const unassign = async (id: string) => {
    try {
      setSavingId(id);
      await apiFetch(`/api/issues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo: null, note: 'Unassigned' }),
      });
      toast.success('Unassigned');
      // Optimistically clear assignee so UI shows 'Assign to Me' immediately
      setAssigneeMap(m => ({ ...m, [id]: null }));
      await loadAssignments();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to unassign');
    } finally {
      setSavingId(null);
    }
  };

  const toggleView = async (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    if (details[id]) return;
    try {
      // Fetch issue details instead of assignment details
      const res = await apiFetch<{ success: boolean; data: { issue: any } }>(`/api/issues/${id}`);
      setDetails(d => ({ ...d, [id]: res.data.issue }));
      // store assignee if available
      setAssigneeMap(m => ({ ...m, [id]: res.data.issue?.assignedTo || null }));
    } catch (e:any) {
      toast.error(e?.message || 'Failed to load details');
    }
  };

  // Auto-load details for all assignments when they load
  useEffect(() => {
    if (assignments.length > 0) {
      assignments.forEach(async (assignment) => {
        if (!details[assignment.id]) {
          try {
            const res = await apiFetch<{ success: boolean; data: { issue: any } }>(`/api/issues/${assignment.id}`);
            setDetails(d => ({ ...d, [assignment.id]: res.data.issue }));
            setAssigneeMap(m => ({ ...m, [assignment.id]: res.data.issue?.assignedTo || null }));
          } catch (e) {
            // Silently fail for individual items
          }
        }
      });
    }
  }, [assignments]);

  useEffect(() => {
    loadAssignments();
  }, []);

  const filtered = assignments.filter(a => {
    const q = query.toLowerCase();
    const matchQ =
      a.title.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      (a.issueTicketId ? a.issueTicketId.toLowerCase().includes(q) : false) ||
      (a.citizenTicketId ? a.citizenTicketId.toLowerCase().includes(q) : false);
    // Prefer optimistic status from statusMap if present
    const currentStatus = (statusMap[a.id] || a.status) as BackendStatus;
    const matchS = status === 'all' ? true : currentStatus.toLowerCase() === status.toLowerCase();
    const matchW = wardFilter ? a.ward.toLowerCase() === wardFilter.toLowerCase() : true;
    return matchQ && matchS && matchW;
  });

  // Group assignments by primary sort criteria, then by status
  const groupedAssignments = () => {
    if (!groupView) return { 'All Items': filtered };

    const groups: Record<string, Record<string, Assignment[]>> = {};
    
    filtered.forEach(assignment => {
      // Get primary group key
      let primaryKey = '';
      switch (primarySort) {
        case 'location':
          primaryKey = assignment.ward || 'Unknown Location';
          break;
        case 'severity':
          primaryKey = assignment.priority || 'Unknown Severity';
          break;
        case 'department':
          const dept = details[assignment.id]?.department;
          primaryKey = dept || 'Unknown Department';
          break;
      }

      // Get status key
      const statusKey = statusMap[assignment.id] || assignment.status;

      if (!groups[primaryKey]) {
        groups[primaryKey] = {};
      }
      if (!groups[primaryKey][statusKey]) {
        groups[primaryKey][statusKey] = [];
      }
      groups[primaryKey][statusKey].push(assignment);
    });

    return groups;
  };

  const grouped = groupedAssignments();

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'High': return 'bg-red-500/20 text-red-400';
      case 'Medium': return 'bg-yellow-500/20 text-yellow-400';
      default: return 'bg-blue-500/20 text-blue-400';
    }
  };

  const formatStatus = (s: BackendStatus) => {
    switch (s) {
      case 'reported': return 'Reported';
      case 'assigned': return 'Assigned';
      case 'in_progress': return 'In Progress';
      case 'resolved': return 'Resolved';
      case 'closed': return 'Closed';
      case 'rejected': return 'Rejected';
      default: return s;
    }
  };

  const updateAssignment = async (id: string) => {
    try {
      setSavingId(id);
      const newStatus = statusMap[id];
      const note = noteMap[id];
      await apiFetch(`/api/issues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, note }),
      });
      toast.success('Issue updated');
      // Optimistically update local assignments so filter reacts immediately
      if (newStatus) {
        setAssignments(prev => prev.map(x => x.id === id ? { ...x, status: newStatus } : x));
      }
      await loadAssignments();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to update');
    } finally {
      setSavingId(null);
    }
  };

  const assignToMe = async (id: string) => {
    if (!user?.id) {
      toast.error('No user context');
      return;
    }
    try {
      setSavingId(id);
      await apiFetch(`/api/issues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo: user.id, status: 'assigned', note: 'Assigned to self' }),
      });
      // Optimistically update local UI
      setAssigneeMap(m => ({ ...m, [id]: user.id }));
      setStatusMap(s => ({ ...s, [id]: 'assigned' }));
      toast.success('Assigned to you');
      await loadAssignments();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to assign');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen pt-24 px-6">
      <div className="container mx-auto max-w-7xl px-2 sm:px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white dark:text-white light:text-black flex items-center gap-2"><ClipboardList className="w-6 h-6"/> Assignments</h1>
            {user?.role === 'municipal_staff' && user?.department && (
              <p className="text-sm text-gray-400 mt-1">
                Showing issues for: <span className="text-blue-400 font-medium">{user.department}</span> Department
              </p>
            )}
            {user?.role === 'department_head' && (
              <p className="text-sm text-gray-400 mt-1">
                Showing: <span className="text-blue-400 font-medium">All Issues</span> (Department Head View)
              </p>
            )}
            {user?.role === 'super_admin' && (
              <p className="text-sm text-gray-400 mt-1">
                Showing: <span className="text-blue-400 font-medium">All Issues</span> (Admin View)
              </p>
            )}
          </div>
          <button onClick={loadAssignments} className="self-start sm:self-auto text-sm px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors">Refresh</button>
        </motion.div>

        <GlassCard className="mt-12 overflow-visible">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <div className="relative w-full sm:w-[min(420px,100%)]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"/>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by id or title"
                className="w-full bg-white/10 border border-white/20 rounded-lg pl-9 pr-3 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:bg-white/10 dark:border-white/20 dark:text-white dark:placeholder-gray-400 light:bg-white light:border-gray-300 light:text-black light:placeholder-gray-500"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-gray-400"/>
              <FilterSelect value={status} onChange={setStatus} />
              <PrimarySortSelect value={primarySort} onChange={setPrimarySort} />
              <button
                onClick={() => setGroupView(!groupView)}
                className={`text-sm px-3 py-2 rounded-lg border transition-colors ${
                  groupView 
                    ? 'bg-blue-500/20 border-blue-400/40 text-blue-200' 
                    : 'bg-white/10 border-white/20 text-gray-300 hover:bg-white/15'
                }`}
              >
                {groupView ? 'List View' : 'Group View'}
              </button>
            </div>
          </div>

          {wardFilter && (
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">Ward: {wardFilter}</span>
              <button
                onClick={() => { setWardFilter(''); searchParams.delete('ward'); setSearchParams(searchParams, { replace: true }); }}
                className="text-xs px-2 py-1 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 text-white dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/15 dark:text-white light:bg-gray-100 light:border-gray-300 light:hover:bg-gray-200 light:text-black"
              >
                Clear Ward Filter
              </button>
            </div>
          )}

          <div className="space-y-6">
            {loading && <div className="text-gray-400 px-2 py-4">Loading...</div>}
            {!loading && filtered.length === 0 && (
              <div className="text-gray-400 px-2 py-4">No assignments found.</div>
            )}
            {!loading && (groupView ? 
              // Grouped view with multi-level sorting
              Object.entries(grouped).map(([primaryGroup, statusGroups]) => (
                <div key={primaryGroup} className="space-y-4">
                  {/* Primary Group Header */}
                  <div className="flex items-center justify-between py-3 border-b border-white/10">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      {primarySort === 'location' && '📍'}
                      {primarySort === 'severity' && (
                        primaryGroup === 'High' ? '🔴' : primaryGroup === 'Medium' ? '🟡' : '🔵'
                      )}
                      {primarySort === 'department' && '🏢'}
                      {primaryGroup}
                    </h3>
                    <span className="text-sm text-gray-400 bg-white/10 px-2 py-1 rounded-full">
                      {Object.values(statusGroups).flat().length} item{Object.values(statusGroups).flat().length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  
                  {/* Status Sub-groups */}
                  {['reported', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'].map(statusKey => {
                    const assignments = statusGroups[statusKey];
                    if (!assignments || assignments.length === 0) return null;
                    
                    return (
                      <div key={statusKey} className="ml-4 space-y-3">
                        <div className="flex items-center gap-2 py-1">
                          <div className="w-3 h-3 rounded-full bg-purple-500/30"></div>
                          <h4 className="text-sm font-medium text-purple-300">
                            {formatStatus(statusKey as BackendStatus)} ({assignments.length})
                          </h4>
                        </div>
                        <div className="ml-5 space-y-3">
                          {assignments.map((a: Assignment) => (
                            <div key={a.id} className="p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/10 light:bg-gray-50 light:border-gray-200 light:hover:bg-gray-100">
                              {/* Assignment card content - keeping original structure */}
                              <div className="flex items-center justify-between">
                                <div className="min-w-0">
                                  <div className="font-medium text-white dark:text-white light:text-black mb-1">{a.title}</div>
                                  <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-2">{a.issueTicketId || a.citizenTicketId || a.id} • Ward {a.ward}</div>
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                  <span className={`text-xs px-2 py-1 rounded-full ${getPriorityBadge(a.priority)}`}>{a.priority}</span>
                                  <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300">{formatStatus(a.status)}</span>
                                </div>
                              </div>
                              {/* Rest of assignment card content would go here - keeping it simple for now */}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )) :
              // Flat list view (original)
              filtered.map((a: Assignment) => (
              <div key={a.id} className="p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/10 light:bg-gray-50 light:border-gray-200 light:hover:bg-gray-100">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="font-medium text-white dark:text-white light:text-black mb-1">{a.title}</div>
                    <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-2">{a.issueTicketId || a.citizenTicketId || a.id} • Ward {a.ward}</div>
                    
                    {/* Show issue details for staff verification */}
                    {details[a.id] && (
                      <div className="mt-2 space-y-2 text-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Ticket IDs:</span>
                            <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">
                              {(details[a.id].issueTicketId || a.issueTicketId) ? (
                                <div className="text-xs">Issue: {details[a.id].issueTicketId || a.issueTicketId}</div>
                              ) : null}
                              {(details[a.id].citizenTicketId || a.citizenTicketId) ? (
                                <div className="text-xs">Citizen: {details[a.id].citizenTicketId || a.citizenTicketId}</div>
                              ) : null}
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Reporter:</span>
                            <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">
                              {details[a.id].reporterName || 'Anonymous'}
                              {details[a.id].reporterEmail && (
                                <div className="text-xs text-gray-400">{details[a.id].reporterEmail}</div>
                              )}
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Category:</span>
                            <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">{details[a.id].category || '-'}</div>
                          </div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Department:</span>
                            <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">{details[a.id].department || '-'}</div>
                          </div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Reported:</span>
                            <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">
                              {details[a.id].createdAt ? new Date(details[a.id].createdAt).toLocaleString() : '-'}
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Location:</span>
                          <div className="text-gray-200 dark:text-gray-200 light:text-gray-800">
                            {details[a.id].location?.address || 'No address provided'}
                            {Array.isArray(details[a.id].location?.coordinates) && (
                              <div className="text-xs text-gray-400 mt-1">
                                Coordinates: {details[a.id].location.coordinates[1]?.toFixed(6)}, {details[a.id].location.coordinates[0]?.toFixed(6)}
                                <a
                                  href={`https://maps.google.com/?q=${details[a.id].location.coordinates[1]},${details[a.id].location.coordinates[0]}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="ml-2 text-blue-400 hover:text-blue-300 underline"
                                >
                                  View on Map
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Description:</span>
                          <div className="text-gray-200 dark:text-gray-200 light:text-gray-800 mt-1 p-2 bg-white/5 rounded border border-white/10 dark:bg-white/5 dark:border-white/10 light:bg-gray-100 light:border-gray-200">
                            {details[a.id].description || 'No description provided'}
                          </div>
                        </div>
                        
                        {/* Show images if available */}
                        {details[a.id].images && details[a.id].images.length > 0 && (
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-gray-600 font-medium">Images:</span>
                            <div className="flex gap-2 mt-2 flex-wrap">
                              {details[a.id].images.map((img: string, idx: number) => (
                                <img
                                  key={idx}
                                  src={img}
                                  alt={`Issue image ${idx + 1}`}
                                  className="w-20 h-20 object-cover rounded border border-white/20 cursor-pointer hover:opacity-80"
                                  onClick={() => window.open(img, '_blank')}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${getPriorityBadge(a.priority)}`}>{a.priority}</span>
                    <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300">{formatStatus(a.status)}</span>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 md:grid-cols-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="text-xs text-gray-400">Status</label>
                    <StatusSelect
                      value={statusMap[a.id] || a.status}
                      onChange={(v)=> setStatusMap(s => ({ ...s, [a.id]: v }))}
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="text-xs text-gray-400">Assignee</label>
                    <AssigneeSelect
                      value={assigneeMap[a.id] || null}
                      onChange={async (newId) => {
                        try {
                          setSavingId(a.id);
                          await apiFetch(`/api/issues/${a.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ assignedTo: newId, note: newId ? 'Reassigned' : 'Unassigned' }),
                          });
                          setAssigneeMap(m => ({ ...m, [a.id]: newId }));
                          toast.success(newId ? 'Reassigned' : 'Unassigned');
                        } catch (e:any) {
                          toast.error(e?.message || 'Failed to reassign');
                        } finally {
                          setSavingId(null);
                        }
                      }}
                    />
                  </div>
                  <input
                    value={noteMap[a.id] || ''}
                    onChange={(e)=> setNoteMap(n => ({ ...n, [a.id]: e.target.value }))}
                    placeholder="Add note (optional)"
                    className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:bg-white/10 dark:border-white/20 dark:text-white dark:placeholder-gray-400 light:bg-white light:border-gray-300 light:text-black light:placeholder-gray-500"
                  />
                  <div className="hidden sm:flex flex-wrap items-center gap-2">
                    <button
                      onClick={()=> updateAssignment(a.id)}
                      disabled={savingId === a.id}
                      className={`text-sm px-3 py-2 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-200 ${savingId === a.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      {savingId === a.id ? 'Saving…' : 'Update'}
                    </button>
                    {assigneeMap[a.id] === user?.id ? (
                      <button disabled className="text-sm px-3 py-2 rounded-lg bg-green-500/20 border border-green-400/40 text-green-200 cursor-default">
                        Assigned to you
                      </button>
                    ) : (
                      <button
                        onClick={()=> assignToMe(a.id)}
                        disabled={savingId === a.id}
                        className={`text-sm px-3 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 ${savingId === a.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                      >
                        Assign to Me
                      </button>
                    )}
                    <button
                      onClick={()=> unassign(a.id)}
                      disabled={savingId === a.id}
                      className={`text-sm px-3 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 ${savingId === a.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      Unassign
                    </button>
                    <button
                      onClick={()=> toggleView(a.id)}
                      className="text-sm px-3 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15"
                    >
                      {expandedId === a.id ? 'Hide' : 'View'}
                    </button>
                  </div>
                  <ActionsMenu
                    saving={savingId === a.id}
                    onUpdate={()=> updateAssignment(a.id)}
                    onAssignToMe={()=> assignToMe(a.id)}
                    onUnassign={()=> unassign(a.id)}
                    onToggleView={()=> toggleView(a.id)}
                    isExpanded={expandedId === a.id}
                  />
                </div>

                {expandedId === a.id && (
                  <div className="mt-3 p-3 rounded-lg bg-white/5 text-sm text-gray-200 overflow-auto dark:bg-white/5 dark:text-gray-200 light:bg-gray-100 light:text-black">
                    {!details[a.id] && <div className="text-gray-400 dark:text-gray-400 light:text-black">Loading details…</div>}
                    {details[a.id] && (
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <div><span className="text-gray-400 dark:text-gray-400 light:text-black">Category:</span> {details[a.id].category || '-'}</div>
                          <div><span className="text-gray-400 dark:text-gray-400 light:text-black">Severity:</span> {details[a.id].severity || '-'}</div>
                          <div><span className="text-gray-400 dark:text-gray-400 light:text-black">Department:</span> {details[a.id].department || '-'}</div>
                          <div><span className="text-gray-400 dark:text-gray-400 light:text-black">Address:</span> {details[a.id].location?.address || '-'}</div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-400 light:text-black">Coordinates:</span>{' '}
                            {Array.isArray(details[a.id].location?.coordinates) ? (
                              <span>
                                {details[a.id].location.coordinates[1]?.toFixed(6)}, {details[a.id].location.coordinates[0]?.toFixed(6)}
                              </span>
                            ) : (
                              <span>-</span>
                            )}
                          </div>
                          {Array.isArray(details[a.id].location?.coordinates) && (
                            <a
                              href={`/staff-dashboard?lat=${details[a.id].location.coordinates[1]}&lng=${details[a.id].location.coordinates[0]}&label=${encodeURIComponent(a.title)}`}
                              className="inline-block mt-2 text-xs px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/15 light:bg-blue-100 light:border-blue-300 light:hover:bg-blue-200 light:text-blue-800"
                            >
                              Open in Map
                            </a>
                          )}
                        </div>
                        <div className="space-y-2 md:col-span-2">
                          <div className="font-medium text-white dark:text-white light:text-black">Description</div>
                          <div className="text-gray-300 dark:text-gray-300 light:text-black whitespace-pre-wrap">{details[a.id].description || '-'}</div>
                          
                          {/* Images Section */}
                          {details[a.id].images && details[a.id].images.length > 0 && (
                            <div className="mt-4">
                              <div className="font-medium text-white dark:text-white light:text-black mb-2">Images ({details[a.id].images.length})</div>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {details[a.id].images.map((image: any, idx: number) => (
                                  <div key={idx} className="relative group">
                                    <img 
                                      src={image.url} 
                                      alt={image.caption || `Issue image ${idx + 1}`}
                                      className="w-full h-24 object-cover rounded-lg border border-white/20 hover:border-white/40 transition-colors cursor-pointer"
                                      onClick={() => window.open(image.url, '_blank')}
                                    />
                                    {image.caption && (
                                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                        {image.caption}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="md:col-span-3">
                          <div className="font-medium text-white dark:text-white light:text-black mb-2">Timeline</div>
                          <div className="space-y-2">
                            {(details[a.id].timeline || []).slice().reverse().map((t: any, idx: number) => (
                              <div key={idx} className="p-2 rounded bg-white/10 flex items-center justify-between dark:bg-white/10 light:bg-gray-200">
                                <div className="text-gray-200 dark:text-gray-200 light:text-black text-sm">{t.description || t.status}</div>
                                <div className="text-xs text-gray-400 dark:text-gray-400 light:text-black">{t.updatedAt ? new Date(t.updatedAt).toLocaleString() : ''}</div>
                              </div>
                            ))}
                            {(!details[a.id].timeline || details[a.id].timeline.length === 0) && (
                              <div className="text-gray-400 dark:text-gray-400 light:text-black">No timeline entries.</div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default StaffAssignments;
