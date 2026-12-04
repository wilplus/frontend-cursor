#import <UIKit/UIKit.h>

@interface FixtureApp : UIResponder <UIApplicationDelegate>
@property(nonatomic, strong) UIWindow *window;
@end

@implementation FixtureApp
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    NSFileManager *files = [NSFileManager defaultManager];
    NSURL *docs = [files URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask].firstObject;
    NSURL *source = [[NSBundle mainBundle] URLForResource:@"Chat-check" withExtension:@"pdf"];
    NSURL *target = [docs URLByAppendingPathComponent:@"Chat-check.pdf"];
    if (![files fileExistsAtPath:target.path]) {
        NSError *error = nil;
        if (![files copyItemAtURL:source toURL:target error:&error]) { NSLog(@"Fixture copy failed: %@", error); }
    }
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = [UIViewController new];
    [self.window makeKeyAndVisible];
    return YES;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool { return UIApplicationMain(argc, argv, nil, NSStringFromClass(FixtureApp.class)); }
}
