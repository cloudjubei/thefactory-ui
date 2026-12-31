import { useState } from 'react'
import { View } from 'react-native'
import { projectShowsShellTab, SHELL_TAB_DEFS } from '../../src/headless/utils/shellNav'
import { shellTabIndicator } from '../../src/headless/utils/navIndicator'
import type { ProjectView } from '../../src/headless/utils/projectViewTypes'
import { ProjectFullViewSettingPanel } from '../../src/native/compound/projects/ProjectFullViewSetting'
import ProjectTemplateField from '../../src/native/compound/projects/ProjectTemplateField'
import NavDrawer from '../../src/native/compound/shell/NavDrawer'
import ProjectViewSwitch from '../../src/native/compound/shell/ProjectViewSwitch'
import {
  FAKE_TEMPLATE_PROJECT,
  fakeTemplateCounts,
  type FakeTemplateMoment,
} from '../../src/testing/templateView'
import type { NativeView } from './views'

const noop = () => {}

function TemplateDrawer({ start, moment }: { start: ProjectView; moment: FakeTemplateMoment }) {
  const [view, setView] = useState(start)
  const { metadata, id, title } = FAKE_TEMPLATE_PROJECT
  const counts = fakeTemplateCounts(moment, view)
  return (
    <View style={{ width: 390, maxWidth: '100%', height: 980 }}>
      <NavDrawer
        open
        onClose={noop}
        topSlot={<ProjectViewSwitch view={view} onChange={setView} />}
        navItems={SHELL_TAB_DEFS.filter(({ key }) => projectShowsShellTab(key, metadata, view)).map(
          ({ key, label }) => ({
            key,
            label,
            active: key === 'app',
            indicator: shellTabIndicator(key, counts, { viewing: key === 'app' }),
            onPress: noop,
          }),
        )}
        projects={[{ key: id, label: title, active: true, onPress: noop }]}
      />
    </View>
  )
}

function TemplateField() {
  const [value, setValue] = useState<Record<string, unknown>>({
    isTemplate: true,
    templateTabs: ['files', 'notes', 'chat'],
  })
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
      <ProjectTemplateField metadata={value} onChange={setValue} />
    </View>
  )
}

function FullView() {
  const [full, setFull] = useState(false)
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
      <ProjectFullViewSettingPanel full={full} onChange={setFull} />
    </View>
  )
}

/** The Dev / Template switch, the tabs a template's developer picks and Full view, on a phone. */
export const TEMPLATE_VIEW_VIEWS: NativeView[] = [
  {
    id: 'template-view-dev',
    title: 'Dev view of a template',
    render: () => <TemplateDrawer start="dev" moment="needs-you" />,
  },
  {
    id: 'template-view',
    title: 'Template view: needs you',
    render: () => <TemplateDrawer start="template" moment="needs-you" />,
  },
  {
    id: 'project-template-field',
    title: 'This project is a template',
    render: () => <TemplateField />,
  },
  { id: 'project-full-view', title: 'Full view', render: () => <FullView /> },
]
