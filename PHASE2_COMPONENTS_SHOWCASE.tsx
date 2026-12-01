/**
 * Phase 2 Components Showcase
 * 
 * This file demonstrates all Phase 2 components and their usage patterns.
 * This is a reference implementation - not intended to be used in production directly.
 * 
 * To use: Copy patterns to your own components
 */

'use client';

import { useState } from 'react';
import {
  AnimatedCard,
  AnimatedButton,
  FadeIn,
  StaggerContainer,
} from '@/components/ui/AnimatedCard';
import {
  ProfileSkeleton,
  StudentGridSkeleton,
  TableSkeleton,
  StatsGridSkeleton,
  PageHeaderSkeleton,
} from '@/components/ui/LoadingSkeletons';
import {
  Modal,
  Pagination,
  EmptyState,
  Loader,
  Badge,
} from '@/components/ui/UtilityComponents';
import { useToast } from '@/components/notifications';
import {
  Save,
  Trash2,
  Search,
  AlertCircle,
  CheckCircle,
  Info,
  AlertTriangle,
} from 'lucide-react';

/**
 * SKELETON LOADERS SHOWCASE
 */
export function SkeletonsShowcase() {
  const [showProfile, setShowProfile] = useState(false);
  const [showStudents, setShowStudents] = useState(false);
  const [showTable, setShowTable] = useState(false);

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold">Loading Skeletons</h2>

      <div className="space-y-4">
        <button
          onClick={() => setShowProfile(!showProfile)}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Toggle Profile Skeleton
        </button>
        {showProfile && <ProfileSkeleton />}
      </div>

      <div className="space-y-4">
        <button
          onClick={() => setShowStudents(!showStudents)}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Toggle Student Grid Skeleton
        </button>
        {showStudents && <StudentGridSkeleton count={3} />}
      </div>

      <div className="space-y-4">
        <button
          onClick={() => setShowTable(!showTable)}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Toggle Table Skeleton
        </button>
        {showTable && <TableSkeleton rows={5} columns={4} />}
      </div>

      <div>
        <h3 className="font-semibold mb-2">Stats Grid Skeleton</h3>
        <StatsGridSkeleton count={4} />
      </div>

      <div>
        <h3 className="font-semibold mb-2">Page Header Skeleton</h3>
        <PageHeaderSkeleton />
      </div>
    </div>
  );
}

/**
 * ANIMATED COMPONENTS SHOWCASE
 */
export function AnimatedComponentsShowcase() {
  const [isLoading, setIsLoading] = useState(false);

  const animationTypes = [
    'fadeIn',
    'slideUp',
    'slideDown',
    'slideLeft',
    'slideRight',
    'scale',
    'bounce',
  ] as const;

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold">Animated Components</h2>

      {/* Animated Cards */}
      <div>
        <h3 className="font-semibold mb-4">Animation Types</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {animationTypes.map((animation, idx) => (
            <AnimatedCard
              key={animation}
              animation={animation}
              delay={idx * 50}
              className="p-6 text-center"
            >
              <h4 className="font-semibold capitalize">{animation}</h4>
              <p className="text-sm text-gray-600 mt-2">300ms animation</p>
            </AnimatedCard>
          ))}
        </div>
      </div>

      {/* Animated Button */}
      <div>
        <h3 className="font-semibold mb-4">Animated Button</h3>
        <div className="flex gap-4 flex-wrap">
          <AnimatedButton
            variant="primary"
            size="lg"
            icon={<Save size={20} />}
            onClick={() => setIsLoading(true)}
          >
            Save
          </AnimatedButton>
          <AnimatedButton
            variant="secondary"
            size="lg"
            onClick={() => setIsLoading(false)}
          >
            Cancel
          </AnimatedButton>
          <AnimatedButton
            variant="danger"
            size="lg"
            icon={<Trash2 size={20} />}
            onClick={() => console.log('Delete')}
          >
            Delete
          </AnimatedButton>
          <AnimatedButton
            variant="primary"
            size="md"
            loading={isLoading}
            onClick={() => setIsLoading(!isLoading)}
          >
            {isLoading ? 'Loading' : 'Click me'}
          </AnimatedButton>
        </div>
      </div>

      {/* Stagger Container */}
      <div>
        <h3 className="font-semibold mb-4">Staggered Animation</h3>
        <StaggerContainer delay={0} staggerDelay={100}>
          <div className="p-4 bg-blue-100 rounded">Item 1</div>
          <div className="p-4 bg-green-100 rounded">Item 2</div>
          <div className="p-4 bg-yellow-100 rounded">Item 3</div>
        </StaggerContainer>
      </div>

      {/* Fade In */}
      <div>
        <h3 className="font-semibold mb-4">Fade In Wrapper</h3>
        <FadeIn delay={200}>
          <div className="p-6 bg-purple-100 rounded">
            This content fades in after 200ms delay
          </div>
        </FadeIn>
      </div>
    </div>
  );
}

/**
 * UTILITY COMPONENTS SHOWCASE
 */
export function UtilityComponentsShowcase() {
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [showEmptyState, setShowEmptyState] = useState(false);

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold">Utility Components</h2>

      {/* Badges */}
      <div>
        <h3 className="font-semibold mb-4">Badges</h3>
        <div className="flex flex-wrap gap-2">
          <Badge variant="primary">Primary</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="error">Error</Badge>
          <Badge variant="info">Info</Badge>
          <Badge
            variant="success"
            icon={<CheckCircle size={16} />}
            size="md"
          >
            With Icon
          </Badge>
        </div>
      </div>

      {/* Loader */}
      <div>
        <h3 className="font-semibold mb-4">Loader</h3>
        <div className="flex gap-4 items-center">
          <div>
            <p className="text-sm mb-2">Small</p>
            <Loader size="sm" />
          </div>
          <div>
            <p className="text-sm mb-2">Medium</p>
            <Loader size="md" />
          </div>
          <div>
            <p className="text-sm mb-2">Large</p>
            <Loader size="lg" />
          </div>
        </div>
      </div>

      {/* Modal */}
      <div>
        <h3 className="font-semibold mb-4">Modal</h3>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Open Modal
        </button>
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Example Modal"
          size="md"
          footer={
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  toast.success('Confirmed!');
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Confirm
              </button>
            </div>
          }
        >
          <p>This is an example modal with animations.</p>
          <p className="mt-4 text-sm text-gray-600">Click Confirm to close.</p>
        </Modal>
      </div>

      {/* Pagination */}
      <div>
        <h3 className="font-semibold mb-4">Pagination</h3>
        <Pagination
          currentPage={currentPage}
          totalPages={5}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Empty State */}
      <div>
        <h3 className="font-semibold mb-4">Empty State</h3>
        <div className="flex gap-4">
          <button
            onClick={() => setShowEmptyState(!showEmptyState)}
            className="px-4 py-2 bg-blue-600 text-white rounded"
          >
            Toggle Empty State
          </button>
        </div>
        {showEmptyState && (
          <div className="mt-4">
            <EmptyState
              icon={<Search className="w-16 h-16" />}
              title="No results found"
              message="Try adjusting your search criteria or filters"
              action={{
                label: 'Clear Filters',
                onClick: () => setShowEmptyState(false),
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * TOAST NOTIFICATIONS SHOWCASE
 */
export function ToastShowcase() {
  const toast = useToast();

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold">Toast Notifications</h2>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => toast.success('Success!', 'Operation completed')}
          className="px-4 py-2 bg-green-600 text-white rounded flex items-center gap-2"
        >
          <CheckCircle size={18} /> Success
        </button>
        <button
          onClick={() => toast.error('Error!', 'Something went wrong')}
          className="px-4 py-2 bg-red-600 text-white rounded flex items-center gap-2"
        >
          <AlertCircle size={18} /> Error
        </button>
        <button
          onClick={() =>
            toast.info('Information', 'Here is some useful information')
          }
          className="px-4 py-2 bg-blue-600 text-white rounded flex items-center gap-2"
        >
          <Info size={18} /> Info
        </button>
        <button
          onClick={() =>
            toast.warning('Warning!', 'Please be careful about this')
          }
          className="px-4 py-2 bg-yellow-600 text-white rounded flex items-center gap-2"
        >
          <AlertTriangle size={18} /> Warning
        </button>
      </div>

      <div className="p-4 bg-blue-50 rounded">
        <p>
          Try clicking the buttons above. Toasts will appear in the top-right
          corner with smooth animations.
        </p>
      </div>
    </div>
  );
}

/**
 * COMPLETE SHOWCASE PAGE
 */
export default function ComponentShowcase() {
  const [activeTab, setActiveTab] = useState<
    'skeletons' | 'animated' | 'utility' | 'toast'
  >('skeletons');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow animate-slide-down">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            Phase 2 Components Showcase
          </h1>

          {/* Tabs */}
          <div className="flex gap-4 flex-wrap">
            {[
              { id: 'skeletons', label: '📦 Skeletons' },
              { id: 'animated', label: '✨ Animated' },
              { id: 'utility', label: '🛠️ Utility' },
              { id: 'toast', label: '🔔 Toast' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id as typeof activeTab)
                }
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <FadeIn delay={100}>
        {activeTab === 'skeletons' && <SkeletonsShowcase />}
        {activeTab === 'animated' && <AnimatedComponentsShowcase />}
        {activeTab === 'utility' && <UtilityComponentsShowcase />}
        {activeTab === 'toast' && <ToastShowcase />}
      </FadeIn>
    </div>
  );
}

/**
 * Usage Instructions:
 * 
 * 1. Import components from @/components/ui
 * 2. Import toast hook from @/components/notifications
 * 3. Use them in your components following the patterns shown above
 * 4. Refer to PHASE2_COMPONENTS_DOCUMENTATION.md for detailed API
 * 5. Check PHASE2_QUICK_REFERENCE.md for quick patterns
 * 
 * Example:
 * 
 * ```tsx
 * import { AnimatedCard, Badge } from '@/components/ui';
 * import { useToast } from '@/components/notifications';
 * 
 * export function MyComponent() {
 *   const toast = useToast();
 *   
 *   return (
 *     <AnimatedCard animation="slideUp" delay={100}>
 *       <h2>Content</h2>
 *       <Badge variant="success">Active</Badge>
 *       <button onClick={() => toast.success('Done!')}>
 *         Click Me
 *       </button>
 *     </AnimatedCard>
 *   );
 * }
 * ```
 */
