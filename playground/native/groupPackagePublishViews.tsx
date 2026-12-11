import { ScrollView, Text, View } from 'react-native'
import { FilesProvider } from 'thefactory-ui/headless'
import DeploymentRunPanel from '../../src/native/compound/deployment/DeploymentRunPanel'
import GroupPackagePublishCard from '../../src/native/compound/process/GroupPackagePublishCard'
import { ProcessGroupLegCard } from '../../src/native/compound/process/ProcessGroupPipeline'
import ProcessGroupParkReview from '../../src/native/compound/process/ProcessGroupParkReview'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  PACKAGE_PUBLISH_STATES,
  type PackagePublishStateId,
} from '../scenes/groupPackagePublishFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => undefined
const declined = async () => false

function Pipeline({ id }: { id: PackagePublishStateId }) {
  const { theme } = useNativeTheme()
  const { group, rows, deployment } = PACKAGE_PUBLISH_STATES[id]
  return (
    <OnFixtures>
      <FilesProvider>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
            {group.park ? <ProcessGroupParkReview group={group} onResume={declined} /> : null}
            {rows.map((wave, i) => (
              <View key={i} style={{ gap: 6 }}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    letterSpacing: 0.6,
                    textTransform: 'uppercase',
                    color: theme.text.muted,
                  }}
                >
                  {i === 0 ? 'Starts at once' : `Then — step ${i + 1}`}
                </Text>
                {wave.map((row) => (
                  <ProcessGroupLegCard
                    key={row.leg.id}
                    row={row}
                    delivery={undefined}
                    now={0}
                    onOpen={noop}
                    onMarkLanded={noop}
                  />
                ))}
                {wave.map((row) => {
                  const view = row.packagePublish
                  if (!view) return null
                  const run =
                    view.deploymentRunId && !view.done && deployment
                      ? deployment.runView(view.deploymentRunId)
                      : undefined
                  return (
                    <GroupPackagePublishCard
                      key={`publish-${row.leg.id}`}
                      view={view}
                      {...(run && deployment
                        ? {
                            deployment: (
                              <DeploymentRunPanel run={run} actions={deployment} folded />
                            ),
                          }
                        : {})}
                    />
                  )
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      </FilesProvider>
    </OnFixtures>
  )
}

const IDS: readonly PackagePublishStateId[] = ['publishing', 'confirming', 'published', 'parked']

/** The publish between group legs at `?view=group-package-publish&state=publishing|confirming|published|parked`, on a phone. */
export const GROUP_PACKAGE_PUBLISH_VIEWS: NativeView[] = [
  {
    id: 'group-package-publish',
    title: 'Publish a package between group legs (?state=publishing|confirming|published|parked)',
    render: (address) => {
      const asked = address.get('state') ?? 'confirming'
      const id = (IDS as readonly string[]).includes(asked)
        ? (asked as PackagePublishStateId)
        : 'confirming'
      return <Pipeline key={id} id={id} />
    },
  },
]
