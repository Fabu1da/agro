import { useEffect, useState, useMemo } from 'react';
import { taskPlans } from '../../lib/api';
import {
  Loader2,
  ClipboardList,
  Calendar,
  ChevronLeft,
  ChevronRight,
  List,
  Grid3X3,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sprout,
} from 'lucide-react';
import {
  format,
  isPast,
  isToday,
  isFuture,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  getWeek,
} from 'date-fns';

type ViewMode = 'calendar' | 'timeline' | 'list';

interface Task {
  id: string;
  weekNumber: number;
  taskName: string;
  instructions: string;
  dueDate: string;
  crop?: { name: string; id: string };
  recommendation?: { id: string };
}

export default function TaskPlans() {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await taskPlans.list();
      setTasks(res?.data?.data || []);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  // Get unique crops for legend
  const crops = useMemo(() => {
    const cropMap = new Map<string, { name: string; color: string }>();
    const colors = [
      'bg-emerald-500',
      'bg-blue-500',
      'bg-amber-500',
      'bg-rose-500',
      'bg-purple-500',
      'bg-cyan-500',
      'bg-orange-500',
      'bg-pink-500',
    ];
    tasks.forEach((task) => {
      if (task.crop && !cropMap.has(task.crop.id)) {
        cropMap.set(task.crop.id, {
          name: task.crop.name,
          color: colors[cropMap.size % colors.length],
        });
      }
    });
    return cropMap;
  }, [tasks]);

  const getCropColor = (cropId?: string) => {
    if (!cropId) return 'bg-gray-400';
    return crops.get(cropId)?.color || 'bg-gray-400';
  };

  // Calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentDate]);

  // Get tasks for a specific day
  const getTasksForDay = (date: Date) => {
    return tasks.filter((task) => isSameDay(new Date(task.dueDate), date));
  };

  // Week tasks calculation is handled inline in timeline view

  // Get task status
  const getTaskStatus = (task: Task) => {
    const dueDate = new Date(task.dueDate);
    if (isPast(dueDate) && !isToday(dueDate)) return 'past';
    if (isToday(dueDate)) return 'today';
    return 'upcoming';
  };

  // Stats
  const stats = useMemo(() => {
    return {
      total: tasks.length,
      upcoming: tasks.filter((t) => isFuture(new Date(t.dueDate))).length,
      today: tasks.filter((t) => isToday(new Date(t.dueDate))).length,
      overdue: tasks.filter(
        (t) => isPast(new Date(t.dueDate)) && !isToday(new Date(t.dueDate))
      ).length,
    };
  }, [tasks]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(
      direction === 'prev'
        ? subMonths(currentDate, 1)
        : addMonths(currentDate, 1)
    );
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    setCurrentDate(
      direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1)
    );
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-primary-600' />
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Task Calendar</h1>
          <p className='text-gray-600 mt-1'>
            Plan and track your farming activities
          </p>
        </div>
        <button
          onClick={() => setCurrentDate(new Date())}
          className='px-4 py-2 text-sm font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors'
        >
          Today
        </button>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
        <div className='bg-white rounded-xl p-4 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-blue-100 rounded-lg'>
              <ClipboardList className='w-5 h-5 text-blue-600' />
            </div>
            <div>
              <p className='text-2xl font-bold text-gray-900'>{stats.total}</p>
              <p className='text-xs text-gray-500'>Total Tasks</p>
            </div>
          </div>
        </div>
        <div className='bg-white rounded-xl p-4 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-amber-100 rounded-lg'>
              <Clock className='w-5 h-5 text-amber-600' />
            </div>
            <div>
              <p className='text-2xl font-bold text-gray-900'>{stats.today}</p>
              <p className='text-xs text-gray-500'>Due Today</p>
            </div>
          </div>
        </div>
        <div className='bg-white rounded-xl p-4 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-emerald-100 rounded-lg'>
              <CheckCircle2 className='w-5 h-5 text-emerald-600' />
            </div>
            <div>
              <p className='text-2xl font-bold text-gray-900'>
                {stats.upcoming}
              </p>
              <p className='text-xs text-gray-500'>Upcoming</p>
            </div>
          </div>
        </div>
        <div className='bg-white rounded-xl p-4 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-red-100 rounded-lg'>
              <AlertCircle className='w-5 h-5 text-red-600' />
            </div>
            <div>
              <p className='text-2xl font-bold text-gray-900'>
                {stats.overdue}
              </p>
              <p className='text-xs text-gray-500'>Past Due</p>
            </div>
          </div>
        </div>
      </div>

      {/* View Toggle & Navigation */}
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-xl p-4 shadow-sm border border-gray-100'>
        <div className='flex items-center gap-2'>
          <button
            onClick={() =>
              viewMode === 'calendar'
                ? navigateMonth('prev')
                : navigateWeek('prev')
            }
            className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
          >
            <ChevronLeft className='w-5 h-5 text-gray-600' />
          </button>
          <h2 className='text-lg font-semibold text-gray-900 min-w-[180px] text-center'>
            {viewMode === 'calendar'
              ? format(currentDate, 'MMMM yyyy')
              : `Week ${getWeek(currentDate)} - ${format(
                  currentDate,
                  'MMM yyyy'
                )}`}
          </h2>
          <button
            onClick={() =>
              viewMode === 'calendar'
                ? navigateMonth('next')
                : navigateWeek('next')
            }
            className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
          >
            <ChevronRight className='w-5 h-5 text-gray-600' />
          </button>
        </div>

        <div className='flex items-center gap-1 bg-gray-100 p-1 rounded-lg'>
          {[
            { mode: 'calendar' as const, icon: Calendar, label: 'Month' },
            { mode: 'timeline' as const, icon: Grid3X3, label: 'Week' },
            { mode: 'list' as const, icon: List, label: 'List' },
          ].map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className='w-4 h-4' />
              <span className='hidden sm:inline'>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Crop Legend */}
      {crops.size > 0 && (
        <div className='flex flex-wrap items-center gap-3 px-1'>
          <span className='text-sm text-gray-500'>Crops:</span>
          {Array.from(crops.entries()).map(([id, { name, color }]) => (
            <div key={id} className='flex items-center gap-1.5'>
              <div className={`w-3 h-3 rounded-full ${color}`} />
              <span className='text-sm text-gray-700'>{name}</span>
            </div>
          ))}
        </div>
      )}

      {tasks.length === 0 ? (
        <div className='bg-gray-50 rounded-xl p-12 text-center'>
          <ClipboardList className='w-16 h-16 text-gray-300 mx-auto mb-4' />
          <h3 className='text-lg font-medium text-gray-900'>No Tasks Yet</h3>
          <p className='text-gray-500 mt-2 max-w-md mx-auto'>
            Generate a seasonal recommendation to get your personalized task
            schedule.
          </p>
        </div>
      ) : (
        <>
          {/* Calendar View */}
          {viewMode === 'calendar' && (
            <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
              {/* Calendar Header */}
              <div className='grid grid-cols-7 bg-gray-50 border-b'>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                  (day) => (
                    <div
                      key={day}
                      className='py-3 text-center text-sm font-medium text-gray-600'
                    >
                      {day}
                    </div>
                  )
                )}
              </div>

              {/* Calendar Grid */}
              <div className='grid grid-cols-7'>
                {calendarDays.map((day, idx) => {
                  const dayTasks = getTasksForDay(day);
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isDayToday = isToday(day);
                  const isSelected =
                    selectedDate && isSameDay(day, selectedDate);

                  return (
                    <div
                      key={idx}
                      onClick={() =>
                        setSelectedDate(
                          isSelected ? null : dayTasks.length > 0 ? day : null
                        )
                      }
                      className={`min-h-[100px] p-2 border-b border-r cursor-pointer transition-colors ${
                        !isCurrentMonth
                          ? 'bg-gray-50 text-gray-400'
                          : 'bg-white'
                      } ${
                        isSelected
                          ? 'bg-primary-50 ring-2 ring-primary-500 ring-inset'
                          : ''
                      } ${dayTasks.length > 0 ? 'hover:bg-gray-50' : ''}`}
                    >
                      <div
                        className={`text-sm font-medium mb-1 w-7 h-7 flex items-center justify-center rounded-full ${
                          isDayToday
                            ? 'bg-primary-600 text-white'
                            : isCurrentMonth
                            ? 'text-gray-900'
                            : 'text-gray-400'
                        }`}
                      >
                        {format(day, 'd')}
                      </div>

                      <div className='space-y-1'>
                        {dayTasks.slice(0, 3).map((task) => (
                          <div
                            key={task.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTask(task);
                            }}
                            className={`text-xs px-2 py-1 rounded-md truncate cursor-pointer transition-all hover:scale-[1.02] ${
                              getTaskStatus(task) === 'past'
                                ? 'bg-gray-100 text-gray-500 line-through'
                                : getTaskStatus(task) === 'today'
                                ? 'bg-amber-100 text-amber-800 font-medium'
                                : 'bg-primary-100 text-primary-700'
                            }`}
                          >
                            <div className='flex items-center gap-1'>
                              <div
                                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getCropColor(
                                  task.crop?.id
                                )}`}
                              />
                              <span className='truncate'>{task.taskName}</span>
                            </div>
                          </div>
                        ))}
                        {dayTasks.length > 3 && (
                          <div className='text-xs text-gray-500 text-center'>
                            +{dayTasks.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Timeline View */}
          {viewMode === 'timeline' && (
            <div className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'>
              <div className='grid grid-cols-7 divide-x'>
                {eachDayOfInterval({
                  start: startOfWeek(currentDate),
                  end: endOfWeek(currentDate),
                }).map((day, idx) => {
                  const dayTasks = getTasksForDay(day);
                  const isDayToday = isToday(day);
                  const isDayPast = isPast(day) && !isDayToday;

                  return (
                    <div key={idx} className='min-h-[400px]'>
                      {/* Day Header */}
                      <div
                        className={`p-3 text-center border-b ${
                          isDayToday
                            ? 'bg-primary-50'
                            : isDayPast
                            ? 'bg-gray-50'
                            : 'bg-white'
                        }`}
                      >
                        <div
                          className={`text-xs uppercase tracking-wide ${
                            isDayToday
                              ? 'text-primary-600 font-semibold'
                              : 'text-gray-500'
                          }`}
                        >
                          {format(day, 'EEE')}
                        </div>
                        <div
                          className={`text-xl font-bold mt-1 ${
                            isDayToday
                              ? 'text-primary-600'
                              : isDayPast
                              ? 'text-gray-400'
                              : 'text-gray-900'
                          }`}
                        >
                          {format(day, 'd')}
                        </div>
                      </div>

                      {/* Tasks */}
                      <div className='p-2 space-y-2'>
                        {dayTasks.length === 0 ? (
                          <div className='text-center py-8'>
                            <div className='text-gray-300 text-xs'>
                              No tasks
                            </div>
                          </div>
                        ) : (
                          dayTasks.map((task) => (
                            <div
                              key={task.id}
                              onClick={() => setSelectedTask(task)}
                              className={`p-2 rounded-lg cursor-pointer transition-all hover:scale-[1.02] border-l-4 ${
                                getTaskStatus(task) === 'past'
                                  ? 'bg-gray-50 border-gray-300'
                                  : getTaskStatus(task) === 'today'
                                  ? 'bg-amber-50 border-amber-400'
                                  : 'bg-primary-50 border-primary-400'
                              }`}
                            >
                              <div className='flex items-start gap-2'>
                                <div
                                  className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${getCropColor(
                                    task.crop?.id
                                  )}`}
                                />
                                <div className='min-w-0'>
                                  <div
                                    className={`text-xs font-medium truncate ${
                                      getTaskStatus(task) === 'past'
                                        ? 'text-gray-500'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {task.taskName}
                                  </div>
                                  <div className='text-xs text-gray-500 mt-0.5'>
                                    {task.crop?.name}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className='space-y-3'>
              {tasks
                .sort(
                  (a, b) =>
                    new Date(a.dueDate).getTime() -
                    new Date(b.dueDate).getTime()
                )
                .map((task) => {
                  const status = getTaskStatus(task);
                  return (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTask(task)}
                      className={`bg-white rounded-xl p-4 shadow-sm border cursor-pointer transition-all hover:shadow-md ${
                        status === 'today'
                          ? 'border-amber-200 bg-amber-50/50'
                          : status === 'past'
                          ? 'border-gray-200 opacity-60'
                          : 'border-gray-100'
                      }`}
                    >
                      <div className='flex items-center gap-4'>
                        <div
                          className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center ${
                            status === 'today'
                              ? 'bg-amber-100'
                              : status === 'past'
                              ? 'bg-gray-100'
                              : 'bg-primary-100'
                          }`}
                        >
                          <span
                            className={`text-lg font-bold ${
                              status === 'today'
                                ? 'text-amber-700'
                                : status === 'past'
                                ? 'text-gray-500'
                                : 'text-primary-700'
                            }`}
                          >
                            {format(new Date(task.dueDate), 'd')}
                          </span>
                          <span
                            className={`text-xs -mt-1 ${
                              status === 'today'
                                ? 'text-amber-600'
                                : status === 'past'
                                ? 'text-gray-400'
                                : 'text-primary-600'
                            }`}
                          >
                            {format(new Date(task.dueDate), 'MMM')}
                          </span>
                        </div>

                        <div className='flex-1 min-w-0'>
                          <div className='flex items-center gap-2'>
                            <h3
                              className={`font-medium ${
                                status === 'past'
                                  ? 'text-gray-500 line-through'
                                  : 'text-gray-900'
                              }`}
                            >
                              {task.taskName}
                            </h3>
                            {status === 'today' && (
                              <span className='px-2 py-0.5 bg-amber-200 text-amber-800 text-xs font-medium rounded-full'>
                                Today
                              </span>
                            )}
                          </div>
                          <div className='flex items-center gap-3 mt-1'>
                            <div className='flex items-center gap-1.5'>
                              <div
                                className={`w-2 h-2 rounded-full ${getCropColor(
                                  task.crop?.id
                                )}`}
                              />
                              <span className='text-sm text-gray-500'>
                                {task.crop?.name}
                              </span>
                            </div>
                            <span className='text-gray-300'>•</span>
                            <span className='text-sm text-gray-500'>
                              Week {task.weekNumber}
                            </span>
                          </div>
                        </div>

                        <ChevronRight className='w-5 h-5 text-gray-400' />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <div
          className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
          onClick={() => setSelectedTask(null)}
        >
          <div
            className='bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden'
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`p-6 ${
                getTaskStatus(selectedTask) === 'today'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                  : getTaskStatus(selectedTask) === 'past'
                  ? 'bg-gradient-to-r from-gray-400 to-gray-500'
                  : 'bg-gradient-to-r from-primary-500 to-primary-600'
              }`}
            >
              <div className='flex items-start justify-between'>
                <div className='flex items-center gap-3'>
                  <div className='p-3 bg-white/20 rounded-xl'>
                    <Sprout className='w-6 h-6 text-white' />
                  </div>
                  <div>
                    <h3 className='text-lg font-semibold text-white'>
                      {selectedTask.taskName}
                    </h3>
                    <p className='text-white/80 text-sm'>
                      {selectedTask.crop?.name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTask(null)}
                  className='p-1 hover:bg-white/20 rounded-lg transition-colors'
                >
                  <ChevronRight className='w-5 h-5 text-white rotate-90' />
                </button>
              </div>
            </div>

            <div className='p-6 space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div className='bg-gray-50 rounded-xl p-4'>
                  <div className='text-xs text-gray-500 uppercase tracking-wide'>
                    Due Date
                  </div>
                  <div className='text-lg font-semibold text-gray-900 mt-1'>
                    {format(new Date(selectedTask.dueDate), 'MMM d, yyyy')}
                  </div>
                </div>
                <div className='bg-gray-50 rounded-xl p-4'>
                  <div className='text-xs text-gray-500 uppercase tracking-wide'>
                    Week
                  </div>
                  <div className='text-lg font-semibold text-gray-900 mt-1'>
                    Week {selectedTask.weekNumber}
                  </div>
                </div>
              </div>

              {selectedTask.instructions && (
                <div>
                  <div className='text-xs text-gray-500 uppercase tracking-wide mb-2'>
                    Instructions
                  </div>
                  <p className='text-gray-700 leading-relaxed'>
                    {selectedTask.instructions}
                  </p>
                </div>
              )}

              <div className='pt-4 border-t'>
                <button
                  onClick={() => setSelectedTask(null)}
                  className='w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors'
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
